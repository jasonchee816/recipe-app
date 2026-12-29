export const bundledPhotoReferences = [
    'bundled:banana-pancakes',
    'bundled:chickpea-salad',
    'bundled:tomato-pasta',
    'bundled:baked-apples',
    'bundled:peanut-butter-toast',
] as const;

export function isBundledPhoto(reference: string) {
    return bundledPhotoReferences.some(photo => photo === reference);
}

export function isRecipePhoto(reference: string) {
    return isBundledPhoto(reference) || /^[a-f0-9]{64}\.jpg$/.test(reference);
}
