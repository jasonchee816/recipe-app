import { render, screen } from '@testing-library/react-native';

import { AppLogo } from '../AppLogo/AppLogo';

test('uses the supplied WebP logo without changing its layout or accessible label', () => {
    render(<AppLogo />);

    const logo = screen.getByRole('image', { name: 'RecipeApp logo' });
    expect(logo).toHaveProp('source', require('../../assets/images/sprout-logo.webp'));
    expect(logo).toHaveProp('resizeMode', 'contain');
    expect(logo).toHaveStyle({ width: 64, height: 64 });
});
