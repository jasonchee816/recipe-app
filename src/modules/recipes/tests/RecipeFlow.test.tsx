import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { faPlus, faRightFromBracket } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import { Alert, FlatList, StyleSheet } from 'react-native';
import * as SafeAreaContext from 'react-native-safe-area-context';
import { FileSystem } from 'react-native-file-access';
import { launchImageLibrary } from 'react-native-image-picker';

import { renderApp } from '../../auth/tests/renderApp';
import { getEncryptedDatabase } from '../../persistence/src/EncryptedDatabase';
import { createTestDatabase } from '../../persistence/tests/sqliteTestDatabase';
import { spacing } from '../../../theme/tokens';
import { onlineRecipeService } from '../../onlineRecipes/src/dependencies';
import { parseRecipe } from '../../onlineRecipes/src/onlineRecipeUtils';
import { apiRecipe } from '../../onlineRecipes/tests/fixtures';
import { NetworkError } from '../../networking/src/HttpClient';

jest.mock('../../persistence/src/EncryptedDatabase', () => ({ getEncryptedDatabase: jest.fn() }));

let db: ReturnType<typeof createTestDatabase>;

beforeEach(() => {
    db = createTestDatabase();
    jest.mocked(getEncryptedDatabase).mockReset().mockResolvedValue(db);
    jest.mocked(launchImageLibrary).mockReset().mockResolvedValue({ didCancel: true });
    jest.mocked(FileSystem.cp).mockClear();
    jest.mocked(FileSystem.unlink).mockClear();
});

afterEach(() => {
    jest.restoreAllMocks();
    db.close();
});

async function signUp() {
    await renderApp();
    fireEvent.press(screen.getByRole('link', { name: 'Sign up' }));
    await screen.findByRole('header', { name: 'Create your account' });
    fireEvent.changeText(screen.getByLabelText('Email address'), 'cook@example.com');
    fireEvent.changeText(screen.getByLabelText('Password'), 'recipe-password');
    fireEvent.changeText(screen.getByLabelText('Confirm password'), 'recipe-password');
    fireEvent.press(screen.getByRole('button', { name: 'Create account' }));
    await screen.findByRole('button', { name: 'Open Banana oat pancakes' });
}

function chooseType(label: string, value: string) {
    fireEvent.press(screen.getByRole('button', { name: label }));
    fireEvent(screen.getByLabelText(`${label} picker`), 'valueChange', value);
    fireEvent.press(screen.getByRole('button', { name: 'Apply' }));
}

test('browses online pages, opens details and searches without changing the local collection', async () => {
    const recipe = parseRecipe(apiRecipe);
    const list = jest
        .spyOn(onlineRecipeService, 'list')
        .mockResolvedValue({ items: [recipe], nextPage: 2, total: 2 });
    const find = jest.spyOn(onlineRecipeService, 'find').mockResolvedValue(recipe);
    await signUp();
    fireEvent.press(screen.getByRole('button', { name: 'Browse online recipes' }));
    await screen.findByRole('button', { name: 'Open online recipe Beef Tostadas' });
    list.mockResolvedValue({
        items: [{ ...recipe, id: 450, name: 'Garden risotto' }],
        nextPage: null,
        total: 2,
    });
    fireEvent.press(screen.getByRole('button', { name: 'Load more online recipes' }));
    await screen.findByRole('button', { name: 'Open online recipe Garden risotto' });
    expect(list).toHaveBeenLastCalledWith(2, '', expect.anything());
    fireEvent.changeText(screen.getByLabelText('Search online recipes'), 'beef');
    list.mockResolvedValue({ items: [recipe], nextPage: null, total: 1 });
    fireEvent.press(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() =>
        expect(
            screen.queryByRole('button', { name: 'Open online recipe Garden risotto' }),
        ).toBeNull(),
    );
    expect(list).toHaveBeenLastCalledWith(1, 'beef', expect.anything());
    fireEvent.press(screen.getByRole('button', { name: 'Open online recipe Beef Tostadas' }));
    await screen.findByText('1. Heat the oil.');
    expect(screen.getByText('• 1 tsp Chili powder')).toBeOnTheScreen();
    expect(find).toHaveBeenCalledWith(449, expect.anything());
    expect(screen.queryByRole('button', { name: 'Edit recipe' })).toBeNull();
});

test('online failures retry and an empty search can be cleared', async () => {
    const list = jest
        .spyOn(onlineRecipeService, 'list')
        .mockRejectedValueOnce(new NetworkError('Check your API key.'))
        .mockResolvedValue({ items: [], nextPage: null, total: 0 });
    await signUp();
    fireEvent.press(screen.getByRole('button', { name: 'Browse online recipes' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Check your API key.');
    fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    await screen.findByText('No recipes found');
    fireEvent.changeText(screen.getByLabelText('Search online recipes'), 'unmatched');
    fireEvent.press(screen.getByRole('button', { name: 'Search' }));
    await screen.findByRole('button', { name: 'Clear search' });
    fireEvent.press(screen.getByRole('button', { name: 'Clear search' }));
    await waitFor(() => expect(list).toHaveBeenLastCalledWith(1, '', expect.anything()));
});

test('uses header sign-out and a floating add action while the list extends into the bottom safe area', async () => {
    jest.spyOn(SafeAreaContext, 'useSafeAreaInsets').mockReturnValue({
        top: 59,
        left: 0,
        right: 0,
        bottom: 34,
    });
    await signUp();
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeOnTheScreen();
    expect(screen.queryByText('Sign out')).toBeNull();
    expect(screen.queryByText('Add recipe')).toBeNull();
    const icons = screen.UNSAFE_getAllByType(FontAwesomeIcon).map(icon => icon.props.icon);
    expect(icons).toEqual(expect.arrayContaining([faPlus, faRightFromBracket]));
    expect(screen.getByRole('button', { name: 'Add recipe' })).toHaveStyle({
        position: 'absolute',
        right: spacing.lg,
        bottom: 34 + spacing.lg,
        width: 56,
        height: 56,
    });
    const list = screen.UNSAFE_getByType(FlatList);
    expect(StyleSheet.flatten(list.props.contentContainerStyle)).toMatchObject({
        paddingBottom: 34 + 56 + spacing.lg * 2,
    });
    expect(list.props.contentInsetAdjustmentBehavior).toBe('never');
    expect(
        screen
            .UNSAFE_getAllByType(SafeAreaContext.SafeAreaView)
            .some(view => JSON.stringify(view.props.edges) === JSON.stringify(['left', 'right'])),
    ).toBe(true);
    fireEvent.press(screen.getByRole('button', { name: 'Add recipe' }));
    await screen.findByRole('header', { name: 'A new favorite' });
});

test('creates with a photo, reads, edits all content, removes the photo, and deletes a recipe', async () => {
    await signUp();
    fireEvent.press(screen.getByRole('button', { name: 'Add recipe' }));
    await screen.findByRole('header', { name: 'A new favorite' });
    fireEvent.press(screen.getByRole('button', { name: 'Save recipe' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Enter a recipe name/);
    fireEvent.changeText(screen.getByLabelText('Recipe name'), 'Garden soup');
    fireEvent.changeText(screen.getByLabelText('Description'), 'Warm and comforting.');
    fireEvent.changeText(screen.getByLabelText('Ingredients'), '1 carrot\n2 cups stock');
    fireEvent.changeText(
        screen.getByLabelText('Cooking steps'),
        'Chop the carrot.\nSimmer in stock.',
    );
    chooseType('Recipe type', 'dinner');
    jest.mocked(launchImageLibrary).mockResolvedValueOnce({
        assets: [{ uri: 'file:///cache/soup.jpg', type: 'image/jpeg' }],
    });
    fireEvent.press(screen.getByRole('button', { name: 'Add photo' }));
    await screen.findByLabelText('Photo of Garden soup');
    fireEvent.press(screen.getByRole('button', { name: 'Save recipe' }));
    await screen.findByRole('button', { name: 'Open Garden soup' });
    expect(FileSystem.cp).toHaveBeenCalledWith(
        '/cache/soup.jpg',
        expect.stringContaining('/recipe-photos/'),
    );
    fireEvent.press(screen.getByRole('button', { name: 'Open Garden soup' }));
    await screen.findByRole('header', { name: 'Garden soup' });
    expect(screen.getByText('• 1 carrot')).toBeOnTheScreen();
    expect(screen.getByText('Simmer in stock.')).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: 'Edit recipe' }));
    await screen.findByRole('header', { name: 'Make it your own' });
    await waitFor(() =>
        expect(screen.getByLabelText('Recipe name')).toHaveProp('value', 'Garden soup'),
    );
    fireEvent.changeText(screen.getByLabelText('Recipe name'), 'Lunch soup');
    fireEvent.changeText(screen.getByLabelText('Description'), 'A new description.');
    fireEvent.changeText(screen.getByLabelText('Ingredients'), '2 carrots\n3 cups stock');
    fireEvent.changeText(
        screen.getByLabelText('Cooking steps'),
        'Slice the carrots.\nCook for 20 minutes.',
    );
    chooseType('Recipe type', 'lunch');
    fireEvent.press(screen.getByRole('button', { name: 'Remove photo' }));
    fireEvent.press(screen.getByRole('button', { name: 'Save recipe' }));
    await screen.findByRole('header', { name: 'Lunch soup' });
    expect(screen.getByText('Lunch')).toBeOnTheScreen();
    expect(screen.getByText('A new description.')).toBeOnTheScreen();
    expect(screen.getByText('• 2 carrots')).toBeOnTheScreen();
    expect(screen.getByText('Cook for 20 minutes.')).toBeOnTheScreen();
    expect(FileSystem.unlink).toHaveBeenCalledWith(expect.stringContaining('/recipe-photos/'));
    const alert = jest.spyOn(Alert, 'alert');
    fireEvent.press(screen.getByRole('button', { name: 'Delete recipe' }));
    expect(alert).toHaveBeenCalledWith('Delete recipe?', expect.any(String), expect.any(Array));
    await act(async () => {
        alert.mock.calls[0][2]?.find(button => button.text === 'Delete')?.onPress?.();
    });
    await screen.findByRole('header', { name: 'Your recipe collection' });
    await waitFor(() =>
        expect(screen.queryByRole('button', { name: 'Open Lunch soup' })).toBeNull(),
    );
    expect(
        (await db.execute('SELECT id FROM recipes WHERE title = ?', ['Lunch soup'])).rows,
    ).toEqual([]);
});

test('filters the collection using bundled recipe types', async () => {
    await signUp();
    chooseType('Filter by recipe type', 'dinner');
    await screen.findByRole('button', { name: 'Open Tomato basil pasta' });
    expect(screen.queryByRole('button', { name: 'Open Banana oat pancakes' })).toBeNull();
    chooseType('Filter by recipe type', '');
    await screen.findByRole('button', { name: 'Open Banana oat pancakes' });
});

test('the unseeded Drinks type shows the empty state and can return to all recipes', async () => {
    await signUp();
    chooseType('Filter by recipe type', 'drinks');
    await screen.findByText('Something delicious starts here');
    expect(screen.queryByRole('button', { name: 'Open Banana oat pancakes' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Add recipe' })).toBeOnTheScreen();
    chooseType('Filter by recipe type', '');
    await screen.findByRole('button', { name: 'Open Banana oat pancakes' });
    expect(screen.queryByText('Something delicious starts here')).toBeNull();
});

test('prepopulated photos can be removed and replaced without deleting bundled assets', async () => {
    await signUp();
    expect(screen.getByLabelText('Photo of Banana oat pancakes')).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: 'Open Banana oat pancakes' }));
    await screen.findByRole('header', { name: 'Banana oat pancakes' });
    fireEvent.press(screen.getByRole('button', { name: 'Edit recipe' }));
    await screen.findByRole('button', { name: 'Remove photo' });
    fireEvent.press(screen.getByRole('button', { name: 'Remove photo' }));
    fireEvent.press(screen.getByRole('button', { name: 'Save recipe' }));
    await screen.findByRole('header', { name: 'Banana oat pancakes' });
    expect(screen.queryByLabelText('Photo of Banana oat pancakes')).toBeNull();
    expect(FileSystem.unlink).not.toHaveBeenCalled();

    fireEvent.press(screen.getByRole('button', { name: 'Edit recipe' }));
    await screen.findByRole('button', { name: 'Add photo' });
    jest.mocked(launchImageLibrary).mockResolvedValueOnce({
        assets: [{ uri: 'file:///cache/pancakes.jpg', type: 'image/jpeg' }],
    });
    fireEvent.press(screen.getByRole('button', { name: 'Add photo' }));
    await screen.findByLabelText('Photo of Banana oat pancakes');
    fireEvent.press(screen.getByRole('button', { name: 'Save recipe' }));
    await screen.findByRole('header', { name: 'Banana oat pancakes' });
    expect(screen.getByLabelText('Photo of Banana oat pancakes')).toHaveProp('source', {
        uri: expect.stringContaining('file:///app/documents/recipe-photos/'),
    });
    expect(FileSystem.unlink).not.toHaveBeenCalled();
    expect(
        (await db.execute('SELECT photo FROM recipes WHERE title = ?', ['Lemon chickpea salad']))
            .rows[0].photo,
    ).toBe('bundled:chickpea-salad');
});
