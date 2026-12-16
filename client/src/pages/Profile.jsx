
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "../context/useAuth";
import { profileApi } from "../services/api";

const INITIAL_FORM = {
    university: "",
    degree: "",
    branch: "",
    graduation_year: "",
    cgpa: "",
    cgpa_scale: "10",
    skills: "",
    skills_confirmed: false,
    preferred_locations: "",
    preferred_work_modes: [],
    preferred_roles: "",
};

const WORK_MODES = ["Remote", "Hybrid", "On-site"];

const parseArray = (value) => {
    if (Array.isArray(value)) {
        return value;
    }

    if (typeof value === "string") {
        try {
            const parsed = JSON.parse(value);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }

    return [];
};

const toCommaSeparated = (value) => {
    return parseArray(value).join(", ");
};

const profileToForm = (profile) => ({
    university: profile.university || "",
    degree: profile.degree || "",
    branch: profile.branch || "",
    graduation_year: profile.graduation_year ?? "",
    cgpa: profile.cgpa ?? "",
    cgpa_scale: String(profile.cgpa_scale ?? 10),
    skills: toCommaSeparated(profile.skills),
    skills_confirmed: Boolean(profile.skills_confirmed),
    preferred_locations: toCommaSeparated(
        profile.preferred_locations
    ),
    preferred_work_modes: parseArray(
        profile.preferred_work_modes
    ),
    preferred_roles: toCommaSeparated(profile.preferred_roles),
});

const parseCommaSeparated = (value) => {
    return [
        ...new Set(
            value
                .split(",")
                .map((item) => item.trim())
                .filter(Boolean)
        ),
    ];
};

function FormField({
    label,
    name,
    value,
    onChange,
    placeholder,
    type = "text",
    required = false,
    min,
    max,
    step,
    maxLength,
    hint,
}) {
    return (
        <div>
            <label
                htmlFor={name}
                className="mb-2 block text-sm font-medium text-slate-200"
            >
                {label}
            </label>

            <input
                id={name}
                name={name}
                type={type}
                value={value}
                onChange={onChange}
                placeholder={placeholder}
                required={required}
                min={min}
                max={max}
                step={step}
                maxLength={maxLength}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
            />

            {hint && (
                <p className="mt-1.5 text-xs text-slate-500">
                    {hint}
                </p>
            )}
        </div>
    );
}

function SectionHeading({ number, title, description }) {
    return (
        <div className="mb-6">
            <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600/15 text-sm font-bold text-brand-400">
                    {number}
                </span>

                <h2 className="text-lg font-bold text-white">
                    {title}
                </h2>
            </div>

            <p className="mt-2 text-sm text-slate-400">
                {description}
            </p>
        </div>
    );
}

export default function Profile() {
    const { user, token } = useAuth();

    const [formData, setFormData] = useState(INITIAL_FORM);
    const [profileExists, setProfileExists] = useState(false);
    const [loading, setLoading] = useState(Boolean(token));
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        let isMounted = true;

        const loadProfile = async () => {
            setLoading(true);
            setError("");

            try {
                const data = await profileApi.get(token);

                if (!isMounted) {
                    return;
                }

                setFormData(profileToForm(data.profile));
                setProfileExists(true);
            } catch (err) {
                if (!isMounted) {
                    return;
                }

                if (err.message === "Student profile not found") {
                    setFormData(INITIAL_FORM);
                    setProfileExists(false);
                } else {
                    setError(
                        err.message || "Unable to load your profile."
                    );
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        if (token) {
            loadProfile();
        }

        return () => {
            isMounted = false;
        };
    }, [token]);

    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));

        setError("");
        setSuccess("");
    };

    const handleWorkModeChange = (mode) => {
        setFormData((previous) => ({
            ...previous,
            preferred_work_modes:
                previous.preferred_work_modes.includes(mode)
                    ? previous.preferred_work_modes.filter(
                        (item) => item !== mode
                    )
                    : [...previous.preferred_work_modes, mode],
        }));

        setError("");
        setSuccess("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        setError("");
        setSuccess("");

        const graduationYear = formData.graduation_year === ""
            ? null
            : Number(formData.graduation_year);

        const cgpa = formData.cgpa === ""
            ? null
            : Number(formData.cgpa);

        const cgpaScale = Number(formData.cgpa_scale);

        if (
            graduationYear !== null &&
            (
                !Number.isInteger(graduationYear) ||
                graduationYear < 2000 ||
                graduationYear > 2100
            )
        ) {
            setError("Graduation year must be between 2000 and 2100.");
            return;
        }

        if (![4, 10].includes(cgpaScale)) {
            setError("Please select a valid CGPA scale.");
            return;
        }

        if (
            cgpa !== null &&
            (
                !Number.isFinite(cgpa) ||
                cgpa < 0 ||
                cgpa > cgpaScale
            )
        ) {
            setError(`CGPA must be between 0 and ${cgpaScale}.`);
            return;
        }

        const profileData = {
            university: formData.university.trim() || null,
            degree: formData.degree.trim() || null,
            branch: formData.branch.trim() || null,
            graduation_year: graduationYear,
            cgpa,
            cgpa_scale: cgpaScale,
            skills: parseCommaSeparated(formData.skills),
            skills_confirmed: formData.skills_confirmed,
            preferred_locations: parseCommaSeparated(
                formData.preferred_locations
            ),
            preferred_work_modes: formData.preferred_work_modes,
            preferred_roles: parseCommaSeparated(
                formData.preferred_roles
            ),
        };

        try {
            setSaving(true);

            const response = profileExists
                ? await profileApi.update(profileData, token)
                : await profileApi.create(profileData, token);

            if (response.profile) {
                setFormData(profileToForm(response.profile));
            }

            setProfileExists(true);
            setSuccess(
                profileExists
                    ? "Your profile has been updated successfully."
                    : "Your student profile has been created successfully."
            );
        } catch (err) {
            setError(
                err.message || "Unable to save your profile. Please try again."
            );
        } finally {
            setSaving(false);
        }
    };

    const inputChange = (event) => handleChange(event);

    if (loading) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
                <div className="text-center">
                    <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-700 border-t-brand-500" />
                    <p className="mt-4 text-sm text-slate-400">
                        Loading your profile...
                    </p>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-slate-950 px-4 py-10 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-4xl">
                <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <Link
                            to="/"
                            className="inline-flex items-center gap-2 text-xl font-bold tracking-tight text-white"
                        >
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-sm">
                                F
                            </span>
                            FitCheck
                        </Link>

                        <p className="mt-6 text-sm font-semibold uppercase tracking-widest text-brand-400">
                            Student dashboard
                        </p>

                        <h1 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">
                            Your student profile
                        </h1>

                        <p className="mt-3 text-sm leading-6 text-slate-400">
                            {user?.name
                                ? `Welcome, ${user.name}. `
                                : ""}
                            Keep your academic details and preferences
                            up to date.
                        </p>
                    </div>

                    <Link
                        to="/internships"
                        className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-brand-500 hover:text-white"
                    >
                        Explore internships →
                    </Link>
                </header>

                <div className="mb-6 rounded-xl border border-blue-500/20 bg-blue-500/10 p-4">
                    <p className="text-sm leading-6 text-blue-200">
                        Your profile helps FitCheck compare your
                        qualifications with internship requirements.
                        Keep your information accurate for more useful
                        eligibility results.
                    </p>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="space-y-6"
                >
                    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl sm:p-8">
                        <SectionHeading
                            number="01"
                            title="Academic information"
                            description="Tell us about your education and institution."
                        />

                        <div className="grid gap-5 sm:grid-cols-2">
                            <FormField
                                label="University / Institution"
                                name="university"
                                value={formData.university}
                                onChange={inputChange}
                                placeholder="e.g. VIT-AP University"
                                maxLength={150}
                            />

                            <FormField
                                label="Degree"
                                name="degree"
                                value={formData.degree}
                                onChange={inputChange}
                                placeholder="e.g. B.Tech"
                                maxLength={100}
                            />

                            <FormField
                                label="Branch / Specialization"
                                name="branch"
                                value={formData.branch}
                                onChange={inputChange}
                                placeholder="e.g. Computer Science"
                                maxLength={150}
                            />

                            <FormField
                                label="Graduation year"
                                name="graduation_year"
                                type="number"
                                value={formData.graduation_year}
                                onChange={inputChange}
                                placeholder="e.g. 2029"
                                min={2000}
                                max={2100}
                            />
                        </div>
                    </section>

                    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl sm:p-8">
                        <SectionHeading
                            number="02"
                            title="Academic performance"
                            description="Add your current CGPA and its grading scale."
                        />

                        <div className="grid gap-5 sm:grid-cols-2">
                            <FormField
                                label="CGPA"
                                name="cgpa"
                                type="number"
                                value={formData.cgpa}
                                onChange={inputChange}
                                placeholder="e.g. 9.5"
                                min={0}
                                max={Number(formData.cgpa_scale)}
                                step="0.01"
                                hint="Leave empty if you don't want to provide it yet."
                            />

                            <div>
                                <label
                                    htmlFor="cgpa_scale"
                                    className="mb-2 block text-sm font-medium text-slate-200"
                                >
                                    CGPA scale
                                </label>

                                <select
                                    id="cgpa_scale"
                                    name="cgpa_scale"
                                    value={formData.cgpa_scale}
                                    onChange={handleChange}
                                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                                >
                                    <option value="10">Out of 10</option>
                                    <option value="4">Out of 4</option>
                                </select>
                            </div>
                        </div>
                    </section>

                    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl sm:p-8">
                        <SectionHeading
                            number="03"
                            title="Skills"
                            description="List the technical and other skills you want FitCheck to consider."
                        />

                        <div>
                            <label
                                htmlFor="skills"
                                className="mb-2 block text-sm font-medium text-slate-200"
                            >
                                Your skills
                            </label>

                            <textarea
                                id="skills"
                                name="skills"
                                rows={3}
                                value={formData.skills}
                                onChange={handleChange}
                                placeholder="e.g. C++, JavaScript, React, Node.js, MySQL"
                                className="w-full resize-y rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                            />

                            <p className="mt-2 text-xs text-slate-500">
                                Separate each skill with a comma.
                            </p>
                        </div>

                        <label className="mt-5 flex cursor-pointer items-start gap-3">
                            <input
                                type="checkbox"
                                checked={formData.skills_confirmed}
                                onChange={(event) => {
                                    setFormData((previous) => ({
                                        ...previous,
                                        skills_confirmed: event.target.checked,
                                    }));
                                }}
                                className="mt-1 h-4 w-4 accent-blue-500"
                            />

                            <span>
                                <span className="block text-sm font-semibold text-slate-200">
                                    I confirm that these skills accurately
                                    represent my abilities.
                                </span>
                                <span className="mt-1 block text-xs text-slate-500">
                                    Only confirm skills you can reasonably
                                    demonstrate.
                                </span>
                            </span>
                        </label>
                    </section>

                    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl sm:p-8">
                        <SectionHeading
                            number="04"
                            title="Internship preferences"
                            description="Tell us what kind of opportunities you're looking for."
                        />

                        <div className="space-y-6">
                            <div>
                                <label
                                    htmlFor="preferred_locations"
                                    className="mb-2 block text-sm font-medium text-slate-200"
                                >
                                    Preferred locations
                                </label>

                                <input
                                    id="preferred_locations"
                                    name="preferred_locations"
                                    value={formData.preferred_locations}
                                    onChange={handleChange}
                                    placeholder="e.g. Bengaluru, Hyderabad, Remote"
                                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                                />

                                <p className="mt-2 text-xs text-slate-500">
                                    Separate locations with commas.
                                </p>
                            </div>

                            <div>
                                <p className="mb-3 text-sm font-medium text-slate-200">
                                    Preferred work modes
                                </p>

                                <div className="grid gap-3 sm:grid-cols-3">
                                    {WORK_MODES.map((mode) => {
                                        const selected =
                                            formData.preferred_work_modes.includes(
                                                mode
                                            );

                                        return (
                                            <label
                                                key={mode}
                                                className={`flex cursor-pointer items-center gap-3 rounded-lg border p-4 transition ${
                                                    selected
                                                        ? "border-brand-500 bg-brand-500/10"
                                                        : "border-slate-700 bg-slate-950 hover:border-slate-500"
                                                }`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={selected}
                                                    onChange={() =>
                                                        handleWorkModeChange(mode)
                                                    }
                                                    className="h-4 w-4 accent-blue-500"
                                                />

                                                <span className="text-sm font-medium text-slate-200">
                                                    {mode}
                                                </span>
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="preferred_roles"
                                    className="mb-2 block text-sm font-medium text-slate-200"
                                >
                                    Preferred roles
                                </label>

                                <textarea
                                    id="preferred_roles"
                                    name="preferred_roles"
                                    rows={3}
                                    value={formData.preferred_roles}
                                    onChange={handleChange}
                                    placeholder="e.g. Software Engineering, Backend Development, Frontend Development"
                                    className="w-full resize-y rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                                />

                                <p className="mt-2 text-xs text-slate-500">
                                    Separate roles with commas.
                                </p>
                            </div>
                        </div>
                    </section>

                    {error && (
                        <div
                            role="alert"
                            className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300"
                        >
                            {error}
                        </div>
                    )}

                    {success && (
                        <div
                            role="status"
                            className="rounded-lg border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-green-300"
                        >
                            {success}
                        </div>
                    )}

                    <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
                        <Link
                            to="/internships"
                            className="rounded-lg border border-slate-700 px-6 py-3 text-center text-sm font-semibold text-slate-300 transition hover:bg-slate-800"
                        >
                            Browse internships
                        </Link>

                        <button
                            type="submit"
                            disabled={saving}
                            className="rounded-lg bg-brand-600 px-7 py-3 font-semibold text-white transition hover:bg-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 focus:ring-offset-slate-950 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {saving
                                ? "Saving profile..."
                                : profileExists
                                    ? "Save changes"
                                    : "Create profile"}
                        </button>
                    </div>
                </form>

                <p className="mt-8 text-center text-xs text-slate-600">
                    FitCheck · Your profile, your opportunities.
                </p>
            </div>
        </main>
    );
}
