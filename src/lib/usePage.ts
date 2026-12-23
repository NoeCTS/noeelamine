import { useLocation } from "react-router-dom";

// The host answers /swiss with /swiss/. Both are the same page, so compare
// addresses without the slash at the end.
export const usePage = () => useLocation().pathname.replace(/(.)\/+$/, "$1");
