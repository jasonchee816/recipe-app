import { fireEvent, render, screen } from '@testing-library/react-native';
import { Modal } from 'react-native';

import { RecipeTypePicker } from '../views/RecipeTypePicker';

test('shows the selected type as a chip and only commits when Apply is pressed', () => {
    const onChange = jest.fn();
    const { rerender } = render(<RecipeTypePicker value='breakfast' onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Recipe type' })).toHaveProp('accessibilityValue', {
        text: 'Breakfast',
    });
    expect(screen.queryByLabelText('Recipe type picker')).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'Recipe type' }));
    expect(screen.getByLabelText('Recipe type picker')).toBeOnTheScreen();
    fireEvent(screen.getByLabelText('Recipe type picker'), 'valueChange', 'dinner');
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.press(screen.getByRole('button', { name: 'Apply' }));
    expect(onChange).toHaveBeenCalledWith('dinner');
    expect(screen.queryByLabelText('Recipe type picker')).toBeNull();
    rerender(<RecipeTypePicker value='dinner' onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Recipe type' })).toHaveProp('accessibilityValue', {
        text: 'Dinner',
    });
});

test('Cancel discards draft selection and reopening uses the current value', () => {
    const onChange = jest.fn();
    render(<RecipeTypePicker value='breakfast' onChange={onChange} />);
    fireEvent.press(screen.getByRole('button', { name: 'Recipe type' }));
    fireEvent(screen.getByLabelText('Recipe type picker'), 'valueChange', 'dinner');
    fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByLabelText('Recipe type picker')).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'Recipe type' }));
    fireEvent.press(screen.getByRole('button', { name: 'Apply' }));
    expect(onChange).toHaveBeenCalledWith('breakfast');
});

test('supports All recipes for the filter and respects disabled state', () => {
    const onChange = jest.fn();
    const { rerender } = render(<RecipeTypePicker value='' onChange={onChange} all disabled />);
    const chip = screen.getByRole('button', { name: 'Filter by recipe type' });
    expect(chip).toBeDisabled();
    expect(chip).toHaveProp('accessibilityValue', { text: 'All recipes' });
    fireEvent.press(chip);
    expect(screen.queryByLabelText('Filter by recipe type picker')).toBeNull();
    rerender(<RecipeTypePicker value='' onChange={onChange} all />);
    fireEvent.press(screen.getByRole('button', { name: 'Filter by recipe type' }));
    expect(screen.getByLabelText('Filter by recipe type picker')).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: 'Apply' }));
    expect(onChange).toHaveBeenCalledWith('');
});

test('Android back dismisses the picker without committing the draft', () => {
    const onChange = jest.fn();
    const { UNSAFE_getByType } = render(<RecipeTypePicker value='breakfast' onChange={onChange} />);
    fireEvent.press(screen.getByRole('button', { name: 'Recipe type' }));
    fireEvent(screen.getByLabelText('Recipe type picker'), 'valueChange', 'dinner');
    fireEvent(UNSAFE_getByType(Modal), 'requestClose');
    expect(screen.queryByLabelText('Recipe type picker')).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
});
