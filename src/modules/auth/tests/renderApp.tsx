import { render, screen } from '@testing-library/react-native';

import App from '../../../../App';

export async function renderApp() {
    const result = render(<App />);
    await screen.findByRole('header', { name: 'Welcome back' });
    return result;
}
