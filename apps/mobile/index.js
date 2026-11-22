// Keep the Expo entry in this workspace rather than pointing Metro at a
// hoisted node_modules path. Android Gradle otherwise resolves expo/AppEntry
// relative to the monorepo root on some Windows/Expo SDK 54 setups.
import { registerRootComponent } from 'expo';
import App from './App';

registerRootComponent(App);
