
const GREENHOUSE_API_BASE_URL =
    "https://boards-api.greenhouse.io/v1/boards";

const INTERNSHIP_TITLE_PATTERN =
    /\b(intern(ship)?|co[\s-]?op|working student|student internship)\b/i;

const GENERIC_JOB_TITLE_PATTERN =
    /^(?:(?:engineering|technical|research|student|technology)\s+)?intern(ship)?$/i;

const JOB_CATEGORY_PATTERNS = [
    {
        category: "cybersecurity",
        pattern: /\b(cyber\s?security|information security|application security|product security|security engineer|security analyst|security[\s-]?(?:software|systems?|platform|application|product)?\s*(?:engineer|developer)|software\s+security|security research|penetration testing|penetration tester|vulnerability research|threat intelligence|soc analyst)\b/i
    },
    {
        category: "hardware_embedded",
        pattern: /\b(embedded systems?|firmware|robotics|robotic|vlsi|asic|fpga|hardware(?:\s+(?:engineer|engineering|intern|technician|design|validation|test|systems?))?|electrical engineer|electronics engineer|chip design|semiconductor|iot|internet of things|mechatronics|silicon design)\b/i
    },
    {
        category: "data_ai",
        pattern: /\b(machine learning|deep learning|artificial intelligence|\bai\b|data science|data scientist|data engineer|analytics engineer|data analyst|business intelligence|computer vision|nlp|natural language processing|generative ai|llm|large language model|research scientist|research engineer)\b/i
    },
    {
        category: "software_engineering",
        pattern: /\b(software engineer|software engineering|software developer|software development|backend|back-end|frontend|front-end|full[\s-]?stack|web developer|mobile developer|android developer|ios developer|application developer|platform engineer|devops|site reliability|sre|cloud engineer|infrastructure engineer|systems engineer|qa engineer|quality assurance|test automation|automation engineer|programmer|programming)\b/i
    },
    {
        category: "product_design",
        pattern: /\b(product designer|product design|ui\/ux|ux designer|ui designer|user experience|user interface|interaction designer|visual designer|graphic designer)\b/i
    },
    {
        category: "business_operations",
        pattern: /\b(product manager|product management|human resources|hr intern|recruiter|recruitment|talent acquisition|sales|marketing|business development|inventory management|operations|finance|accounting|legal|customer success|customer support|public relations|communications|supply chain|procurement|administration)\b/i
    }
];

const decodeHtmlEntities = (value) => {
    const entities = {
        amp: "&",
        lt: "<",
        gt: ">",
        quot: '"',
        apos: "'",
        nbsp: " "
    };

    return value.replace(
        /&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,
        (match, entity) => {
            if (entity.startsWith("#x")) {
                return String.fromCodePoint(
                    parseInt(entity.slice(2), 16)
                );
            }

            if (entity.startsWith("#")) {
                return String.fromCodePoint(
                    parseInt(entity.slice(1), 10)
                );
            }

            return entities[entity.toLowerCase()] ?? match;
        }
    );
};

const htmlToText = (html) => {
    if (!html) {
        return null;
    }

    let text = String(html);

    text = decodeHtmlEntities(text);
    text = decodeHtmlEntities(text);

    text = text
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
        .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ");

    text = text
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(
            /<\/(p|div|li|h[1-6]|tr|section)>/gi,
            "\n"
        );

    text = text.replace(/<[^>]*>/g, " ");

    text = text
        .replace(/[ \t]+/g, " ")
        .replace(/\n\s+/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();

    return text || null;
};

const classifyJobCategory = (title, description) => {
    const normalizedTitle =
        typeof title === "string" ? title.trim() : "";

    const normalizedDescription =
        typeof description === "string" ? description : "";

    // Specific technical categories take priority over software engineering.
    // Hardware is checked before data/AI because a hardware role may mention AI.
    for (const rule of JOB_CATEGORY_PATTERNS) {
        if (
            rule.category !== "software_engineering" &&
            rule.pattern.test(normalizedTitle)
        ) {
            return rule.category;
        }
    }

    const softwareRule = JOB_CATEGORY_PATTERNS.find(
        rule => rule.category === "software_engineering"
    );

    if (softwareRule?.pattern.test(normalizedTitle)) {
        return "software_engineering";
    }

    // Description-based classification is only appropriate when the title
    // does not identify a specific job function.
    if (!GENERIC_JOB_TITLE_PATTERN.test(normalizedTitle)) {
        return "uncategorized";
    }

    for (const rule of JOB_CATEGORY_PATTERNS) {
        if (rule.pattern.test(normalizedDescription)) {
            return rule.category;
        }
    }

    return "uncategorized";
};

const extractWorkMode = (title, description) => {
    let text = `${title || ""}\n${description || ""}`;

    // Remove explicit negative remote statements before detecting modes.
    // Example: "onsite in Bangalore (No remote options)".
    text = text.replace(
        /\b(?:no|not|without)\s+(?:fully\s+)?remote(?:\s+(?:options?|work|working))?\b/gi,
        " "
    );

    const detectedModes = new Set();

    if (
        /\b(remote|fully remote|work from home|work-from-home)\b/i
            .test(text)
    ) {
        detectedModes.add("Remote");
    }

    if (/\bhybrid\b/i.test(text)) {
        detectedModes.add("Hybrid");
    }

    if (
        /\b(on[\s-]?site|in[\s-]?office|in[\s-]?person|office[\s-]?based)\b/i
            .test(text)
    ) {
        detectedModes.add("On-site");
    }

    if (detectedModes.size !== 1) {
        return null;
    }

    return [...detectedModes][0];
};

const extractGraduationYears = (description) => {
    if (typeof description !== "string" || !description.trim()) {
        return null;
    }

    const years = new Set();

    const yearPattern = /20\d{2}/g;

    const graduationContextPattern =
        /\b(graduat(?:e|es|ed|ing|ion)|class|batch|pass(?:ing)?[\s-]?out)\b/i;

    const sentences = description
        .split(/[\n.;!?]+/)
        .map(sentence => sentence.trim())
        .filter(Boolean);

    for (const sentence of sentences) {
        if (!graduationContextPattern.test(sentence)) {
            continue;
        }

        const matches = sentence.match(yearPattern) || [];

        for (const year of matches) {
            const numericYear = Number(year);

            if (numericYear >= 2000 && numericYear <= 2099) {
                years.add(numericYear);
            }
        }

        // Support compact ranges such as "2027-2028 graduates".
        const rangeMatch = sentence.match(
            /\b(20\d{2})\s*[-–]\s*(20\d{2})\b/
        );

        if (rangeMatch) {
            const start = Number(rangeMatch[1]);
            const end = Number(rangeMatch[2]);

            if (end >= start && end - start <= 5) {
                for (let year = start; year <= end; year += 1) {
                    years.add(year);
                }
            }
        }
    }

    return years.size > 0
        ? [...years].sort((a, b) => a - b)
        : null;
};

const extractCgpaRequirement = (description) => {
    if (typeof description !== "string" || !description.trim()) {
        return {
            minimum_cgpa: null,
            cgpa_scale: null
        };
    }

    const matches = [];

    const cgpaPattern =
        /\b(?:minimum|min\.?|at least|above|greater than or equal to|>=)?\s*(?:a\s+)?(?:CGPA|GPA)\s*(?:of\s*)?(\d{1,2}(?:\.\d{1,2})?)(?:\s*(?:\/|out of)\s*(4|5|10)(?:\.0)?)?/gi;

    let match;

    while ((match = cgpaPattern.exec(description)) !== null) {
        const minimum = Number(match[1]);
        const scale = match[2] ? Number(match[2]) : null;

        if (
            !Number.isFinite(minimum) ||
            minimum <= 0 ||
            minimum > 100 ||
            !scale
        ) {
            continue;
        }

        if (minimum > scale) {
            continue;
        }

        matches.push({
            minimum_cgpa: minimum,
            cgpa_scale: scale
        });
    }

    const uniqueMatches = new Map();

    for (const item of matches) {
        const key = `${item.minimum_cgpa}:${item.cgpa_scale}`;
        uniqueMatches.set(key, item);
    }

    if (uniqueMatches.size !== 1) {
        return {
            minimum_cgpa: null,
            cgpa_scale: null
        };
    }

    return [...uniqueMatches.values()][0];
};

const extractExplicitArrayRequirement = (
    description,
    labels
) => {
    if (typeof description !== "string" || !description.trim()) {
        return null;
    }

    const escapedLabels = labels
        .map(label =>
            label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
        )
        .join("|");

    const pattern = new RegExp(
        `(?:^|\\n)\\s*(?:${escapedLabels})\\s*:\\s*([^\\n]+)`,
        "i"
    );

    const match = description.match(pattern);

    if (!match) {
        return null;
    }

    const values = match[1]
        .split(/[,;|]/)
        .map(value => value.trim())
        .filter(Boolean);

    return values.length > 0
        ? [...new Set(values)]
        : null;
};

const extractEligibilityRequirements = (description) => {
    const cgpa = extractCgpaRequirement(description);

    return {
        minimum_cgpa: cgpa.minimum_cgpa,
        cgpa_scale: cgpa.cgpa_scale,

        eligible_degrees: extractExplicitArrayRequirement(
            description,
            ["Eligible degrees", "Eligible degree"]
        ),

        eligible_branches: extractExplicitArrayRequirement(
            description,
            ["Eligible branches", "Eligible branch"]
        ),

        eligible_graduation_years:
            extractGraduationYears(description),

        required_skills: extractExplicitArrayRequirement(
            description,
            ["Required skills", "Mandatory skills"]
        ),

        preferred_skills: extractExplicitArrayRequirement(
            description,
            ["Preferred skills", "Desired skills", "Good to have"]
        )
    };
};

const CURRENCY_PATTERN =
    "(INR|USD|EUR|GBP|CAD|AUD|SGD|AED|JPY|CHF|NZD|HKD|SEK|NOK|DKK)";

const AMOUNT_PATTERN =
    "(\\d{1,3}(?:,\\d{3})+|\\d+)(\\.\\d{1,2})?";

// Unicode escapes avoid source-file encoding ambiguity.
const CURRENCY_SYMBOL_PATTERN =
    "[\\u20B9\\u20AC\\u00A3$\\u00A5]";

const MONTHLY_PATTERN =
    /\b(per\s+month|a\s+month|monthly|\/\s*month|\/\s*mo)\b/i;

const NON_MONTHLY_PATTERN =
    /\b(per\s+hour|hourly|per\s+week|weekly|per\s+year|yearly|annually|annual)\b/i;

const RANGE_SEPARATOR_PATTERN =
    /^\s*(?:-|[\u2013\u2014]|\bto\b)/i;

const getCurrencyFromMatch = (matchedText) => {
    const codeMatch = matchedText.match(
        new RegExp(`\\b${CURRENCY_PATTERN}\\b`, "i")
    );

    if (codeMatch) {
        return codeMatch[1].toUpperCase();
    }

    const symbolMatch = matchedText.match(
        new RegExp(CURRENCY_SYMBOL_PATTERN)
    );

    const unambiguousSymbols = {
        "\u20B9": "INR",
        "\u20AC": "EUR",
        "\u00A3": "GBP",
        "\u00A5": "JPY"
    };

    return unambiguousSymbols[symbolMatch?.[0]] || null;
};

const extractStipend = (title, description) => {
    const text = `${title || ""}\n${description || ""}`;

    if (
        /\b(unpaid|without\s+(?:a\s+)?(?:pay|stipend|compensation))\b/i
            .test(text)
    ) {
        return {
            stipend_amount: 0,
            stipend_currency: null
        };
    }

    const candidates = [];

    const currencyRegex = new RegExp(
        `(?:\\b${CURRENCY_PATTERN}\\b\\s*|${CURRENCY_SYMBOL_PATTERN}\\s*)${AMOUNT_PATTERN}`,
        "gi"
    );

    let match;

    while ((match = currencyRegex.exec(text)) !== null) {
        const matchedText = match[0];

        const parsedAmountMatch = matchedText.match(
            new RegExp(AMOUNT_PATTERN)
        );

        if (!parsedAmountMatch) {
            continue;
        }

        const amount = Number(
            `${parsedAmountMatch[1].replace(/,/g, "")}${parsedAmountMatch[2] || ""}`
        );

        const currency = getCurrencyFromMatch(matchedText);

        if (
            !currency ||
            !Number.isFinite(amount) ||
            amount < 0
        ) {
            continue;
        }

        const contextStart = Math.max(0, match.index - 60);
        const contextEnd = Math.min(
            text.length,
            currencyRegex.lastIndex + 60
        );

        const context = text.slice(contextStart, contextEnd);

        if (!MONTHLY_PATTERN.test(context)) {
            continue;
        }

        if (NON_MONTHLY_PATTERN.test(context)) {
            continue;
        }

        // Reject the first endpoint of a range.
        const followingText = text.slice(
            currencyRegex.lastIndex,
            currencyRegex.lastIndex + 15
        );

        if (RANGE_SEPARATOR_PATTERN.test(followingText)) {
            continue;
        }

        // Reject the second endpoint of a range.
        const precedingText = text.slice(
            Math.max(0, match.index - 15),
            match.index
        );

        if (/[-\u2013\u2014]\s*$/.test(precedingText)) {
            continue;
        }

        candidates.push({
            stipend_amount: amount,
            stipend_currency: currency
        });
    }

    if (candidates.length === 0) {
        return {
            stipend_amount: null,
            stipend_currency: null
        };
    }

    const uniqueCandidates = new Map();

    for (const candidate of candidates) {
        const key =
            `${candidate.stipend_amount}:${candidate.stipend_currency}`;

        uniqueCandidates.set(key, candidate);
    }

    if (uniqueCandidates.size !== 1) {
        return {
            stipend_amount: null,
            stipend_currency: null
        };
    }

    return [...uniqueCandidates.values()][0];
};

const normalizeGreenhouseJob = ({
    job,
    boardToken,
    companyName,
    fetchedAt
}) => {
    const location =
        job.location?.name ||
        job.offices
            ?.map((office) => office.location || office.name)
            .filter(Boolean)
            .join(", ") ||
        "Not specified";

    const applicationUrl = job.absolute_url;

    if (!applicationUrl) {
        return null;
    }

    const description = htmlToText(job.content);

    const stipend = extractStipend(
        job.title,
        description
    );

    const eligibility = extractEligibilityRequirements(
        description
    );

    return {
        company: companyName,
        role: job.title.trim(),
        job_category: classifyJobCategory(
            job.title,
            description
        ),
        location,
        description,
        work_mode: extractWorkMode(job.title, description),
        stipend_amount: stipend.stipend_amount,
        stipend_currency: stipend.stipend_currency,

        ...eligibility,

        application_url: applicationUrl,
        source_url: `https://boards.greenhouse.io/${boardToken}`,
        application_deadline: null,

        source_platform: "greenhouse",
        source_board: boardToken,
        external_job_id: String(job.id),
        listing_status: "open",
        last_seen_at: fetchedAt,
        last_verified_at: fetchedAt,

        source_updated_at: job.updated_at || null
    };
};

const validateBoardJobIds = (jobs) => {
    const observedJobIds = [];

    for (const job of jobs) {
        if (
            !job ||
            !(
                typeof job.id === "number" ||
                typeof job.id === "string"
            ) ||
            !String(job.id).trim()
        ) {
            throw new Error(
                "Greenhouse API returned a job without a valid ID; board fetch is incomplete"
            );
        }

        observedJobIds.push(String(job.id).trim());
    }

    return [...new Set(observedJobIds)];
};

const fetchGreenhouseBoard = async ({
    boardToken,
    companyName
}) => {
    if (
        typeof boardToken !== "string" ||
        !boardToken.trim()
    ) {
        throw new Error(
            "A valid Greenhouse board token is required"
        );
    }

    if (
        typeof companyName !== "string" ||
        !companyName.trim()
    ) {
        throw new Error(
            "A company name is required"
        );
    }

    const normalizedBoardToken = boardToken.trim();
    const normalizedCompanyName = companyName.trim();

    const url =
        `${GREENHOUSE_API_BASE_URL}/` +
        `${encodeURIComponent(normalizedBoardToken)}/jobs?content=true`;

    const response = await fetch(url, {
        method: "GET",
        headers: {
            Accept: "application/json",
            "User-Agent": "FitCheck-InternshipCollector/1.0"
        },
        signal: AbortSignal.timeout(15000)
    });

    if (!response.ok) {
        throw new Error(
            `Greenhouse API request failed for "${normalizedCompanyName}" ` +
            `with HTTP ${response.status}`
        );
    }

    const data = await response.json();

    if (!data || !Array.isArray(data.jobs)) {
        throw new Error(
            "Greenhouse API returned an unexpected response"
        );
    }

    const observedJobIds = validateBoardJobIds(data.jobs);

    const fetchedAt = new Date().toISOString();

    const internships = data.jobs
        .filter((job) => {
            return (
                typeof job.title === "string" &&
                INTERNSHIP_TITLE_PATTERN.test(job.title)
            );
        })
        .map((job) =>
            normalizeGreenhouseJob({
                job,
                boardToken: normalizedBoardToken,
                companyName: normalizedCompanyName,
                fetchedAt
            })
        )
        .filter(Boolean);

    return {
        internships,
        observedJobIds,
        boardToken: normalizedBoardToken,
        companyName: normalizedCompanyName,
        fetchedAt,
        boardFetchComplete: true
    };
};

const fetchGreenhouseInternships = async (options) => {
    const board = await fetchGreenhouseBoard(options);

    return board.internships;
};

module.exports = {
    fetchGreenhouseBoard,
    fetchGreenhouseInternships,
    extractWorkMode,
    extractStipend,
    classifyJobCategory,
    extractGraduationYears,
    extractCgpaRequirement,
    extractEligibilityRequirements
};
