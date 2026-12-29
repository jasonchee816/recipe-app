/**
 * @format
 */

import { screen } from '@testing-library/react-native';
import { renderApp } from '../src/modules/auth/tests/renderApp';

test('renders correctly', async () => {
    await renderApp();
    expect(screen.getByRole('header', { name: 'Welcome back' })).toBeOnTheScreen();
});
