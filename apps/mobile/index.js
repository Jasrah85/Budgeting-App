// Custom app entry.
//
// Registers AsyncStorage as the Supabase session store BEFORE
// expo-router evaluates any app code.  Import order is load order:
// registerSessionStorage.js fully executes (including its
// registration statement) before 'expo-router/entry' runs.
//
// Do not add imports above the first line.

import './registerSessionStorage';
import 'expo-router/entry';
