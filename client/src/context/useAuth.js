
import { useContext } from "react";
import AuthContext from "./AuthContext.jsx";

// Access authentication state and actions.
export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error(
            "useAuth must be used inside an AuthProvider"
        );
    }

    return context;
}
