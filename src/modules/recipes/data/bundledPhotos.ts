import type { ImageSourcePropType } from 'react-native';

import { isBundledPhoto } from '../src/recipePhotoReferences';

const images: Record<string, ImageSourcePropType> = {
    'bundled:banana-pancakes': require('../../../assets/images/recipes/banana-pancakes.jpg'),
    'bundled:chickpea-salad': require('../../../assets/images/recipes/chickpea-salad.jpg'),
    'bundled:tomato-pasta': require('../../../assets/images/recipes/tomato-pasta.jpg'),
    'bundled:baked-apples': require('../../../assets/images/recipes/baked-apples.jpg'),
    'bundled:peanut-butter-toast': require('../../../assets/images/recipes/peanut-butter-toast.jpg'),
};

export function bundledPhotoSource(reference: string) {
    return isBundledPhoto(reference) ? images[reference] : undefined;
}
