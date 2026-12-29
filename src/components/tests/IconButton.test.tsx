import { faPlus } from '@fortawesome/free-solid-svg-icons';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { lightColors } from '../../theme/tokens';
import { IconButton } from '../IconButton/IconButton';

test('icon-only actions have accessible names and a minimum 48-point touch target', () => {
    const onPress = jest.fn();
    render(
        <IconButton
            label='Add recipe'
            icon={faPlus}
            color={lightColors.primary}
            onPress={onPress}
        />,
    );
    const button = screen.getByRole('button', { name: 'Add recipe' });
    expect(button).toHaveStyle({ minWidth: 48, minHeight: 48 });
    fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
});

test('pending icon actions expose busy state and block duplicate presses', () => {
    const onPress = jest.fn();
    render(
        <IconButton
            label='Sign out'
            icon={faPlus}
            color={lightColors.primary}
            onPress={onPress}
            loading
        />,
    );
    const button = screen.getByRole('button', { name: 'Sign out' });
    expect(button).toBeDisabled();
    expect(button).toHaveProp('accessibilityState', { busy: true, disabled: true });
    fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
});
