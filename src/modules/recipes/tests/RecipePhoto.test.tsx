import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { bundledPhotoSource } from '../data/bundledPhotos';
import { sampleRecipes } from '../data/sampleRecipes';
import { RecipePhoto } from '../views/RecipePhoto';

test.each(sampleRecipes)('renders bundled offline photo for $title', sample => {
    render(<RecipePhoto uri={sample.photo} title={sample.title} />);
    expect(screen.getByLabelText(`Photo of ${sample.title}`)).toHaveProp(
        'source',
        bundledPhotoSource(sample.photo),
    );
    expect(screen.getByTestId('recipe-photo-frame')).toHaveStyle({
        width: '100%',
        aspectRatio: 1.7,
        overflow: 'hidden',
    });
    expect(screen.getByLabelText(`Photo of ${sample.title}`)).toHaveStyle({
        position: 'absolute',
        width: '100%',
        height: '100%',
    });
});

test('keeps personal file photos working and falls back if an image fails', () => {
    const uri = 'file:///app/documents/photo.jpg';
    const { rerender } = render(<RecipePhoto uri={uri} title='Soup' />);
    expect(screen.getByLabelText('Photo of Soup')).toHaveProp('source', { uri });
    expect(screen.getByLabelText('Photo of Soup')).toHaveStyle({
        position: 'absolute',
        width: '100%',
        height: '100%',
    });
    fireEvent(screen.getByLabelText('Photo of Soup'), 'error');
    expect(screen.getByText('Photo unavailable')).toBeOnTheScreen();
    rerender(<RecipePhoto uri='bundled:banana-pancakes' title='Pancakes' />);
    expect(screen.getByLabelText('Photo of Pancakes')).toBeOnTheScreen();
    rerender(<RecipePhoto uri={null} title='Pancakes' />);
    expect(screen.getByText('Made with love')).toBeOnTheScreen();
});

test('displays toast photographer attribution and working source/license links', () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    render(<RecipePhoto uri='bundled:peanut-butter-toast' title='Toast' />);
    fireEvent.press(screen.getByRole('link', { name: 'NIAID' }));
    expect(open).toHaveBeenLastCalledWith(
        'https://commons.wikimedia.org/wiki/File:Peanut_ButterToast_(32136852453).jpg',
    );
    fireEvent.press(screen.getByRole('link', { name: 'CC BY 2.0' }));
    expect(open).toHaveBeenLastCalledWith('https://creativecommons.org/licenses/by/2.0/');
    open.mockRestore();
});
