
const API_BASE_URL = (
    import.meta.env.VITE_API_BASE_URL || "/api"
).replace(/\/$/, "");

/**
 * Reusable API request handler.
 * Parses JSON responses and provides consistent error handling.
 * Supports optional JWT authentication.
 */
async function request(endpoint, options = {}) {
    const { token, ...requestOptions } = options;

    const config = {
        ...requestOptions,
        headers: {
            ...(requestOptions.body
                ? { "Content-Type": "application/json" }
                : {}),
            ...(token
                ? { Authorization: `Bearer ${token}` }
                : {}),
            ...requestOptions.headers,
        },
    };

    let response;

    try {
        response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    } catch {
        throw new Error(
            "Unable to connect to the server. Please check whether the backend is running."
        );
    }

    const data = await response.json().catch(() => null);

    if (!response.ok) {
        throw new Error(
            data?.message || `Request failed with status ${response.status}.`
        );
    }

    return data;
}

/**
 * Converts an object into URL query parameters.
 * Empty, null, and undefined values are omitted.
 */
function buildQueryParams(params = {}) {
    const searchParams = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
            searchParams.append(key, String(value));
        }
    });

    const query = searchParams.toString();

    return query ? `?${query}` : "";
}

const internshipApi = {
    getAll(params = {}) {
        return request(`/internships${buildQueryParams(params)}`);
    },

    search(params = {}) {
        return request(`/search${buildQueryParams(params)}`);
    },

    getById(id) {
        return request(`/internships/${encodeURIComponent(id)}`);
    },

    checkEligibility(id, token) {
        return request(
            `/internships/${encodeURIComponent(id)}/eligibility`,
            {
                method: "GET",
                token,
            }
        );
    },

    create(internship) {
        return request("/internships", {
            method: "POST",
            body: JSON.stringify(internship),
        });
    },

    update(id, internship) {
        return request(`/internships/${encodeURIComponent(id)}`, {
            method: "PATCH",
            body: JSON.stringify(internship),
        });
    },

    replace(id, internship) {
        return request(`/internships/${encodeURIComponent(id)}`, {
            method: "PUT",
            body: JSON.stringify(internship),
        });
    },

    remove(id) {
        return request(`/internships/${encodeURIComponent(id)}`, {
            method: "DELETE",
        });
    },
};

const authApi = {
    register(userData) {
        return request("/auth/register", {
            method: "POST",
            body: JSON.stringify(userData),
        });
    },

    login(credentials) {
        return request("/auth/login", {
            method: "POST",
            body: JSON.stringify(credentials),
        });
    },

    getCurrentUser(token) {
        return request("/auth/me", {
            method: "GET",
            token,
        });
    },
};

const profileApi = {
    get(token) {
        return request("/profile", {
            method: "GET",
            token,
        });
    },

    create(profileData, token) {
        return request("/profile", {
            method: "POST",
            body: JSON.stringify(profileData),
            token,
        });
    },

    update(profileData, token) {
        return request("/profile", {
            method: "PATCH",
            body: JSON.stringify(profileData),
            token,
        });
    },
};

export { authApi, profileApi };
export default internshipApi;
