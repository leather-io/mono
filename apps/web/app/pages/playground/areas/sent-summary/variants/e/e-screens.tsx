import { detailsScreens } from '../d/d-screens';

// Variant e: variant d's screens with the pending actions directly under the
// hero's status instead of in the footer. Everything else is d's layout
// (../d/d-layout.tsx), so the two differ in this one argument.
export const eScreens = detailsScreens('under-status');
