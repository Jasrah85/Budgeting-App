// Must be imported (and thus fully evaluated) before anything that
// touches the `supabase` singleton.  See index.js.
import AsyncStorage from '@react-native-async-storage/async-storage';

import { registerSessionStorage } from '@clarity/api';

registerSessionStorage(AsyncStorage);
