import Config from 'react-native-config';

import { HttpClient } from '../../networking/src/HttpClient';
import { OnlineRecipeService } from './OnlineRecipeService';

// Demo only: build-time environment values can be extracted from the mobile app.
const client = new HttpClient('https://recipeapi.io/api/v1', () => Config.RECIPE_API_KEY ?? '');

export const onlineRecipeService = new OnlineRecipeService(client);
