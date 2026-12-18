const SKILL_ALIASES = new Map([
  ["python", "Python"],
  ["python3", "Python"],
  ["java", "Java"],
  ["core java", "Java"],
  ["javascript", "JavaScript"],
  ["js", "JavaScript"],
  ["typescript", "TypeScript"],
  ["ts", "TypeScript"],
  ["c++", "C++"],
  ["cpp", "C++"],
  ["c#", "C#"],
  ["csharp", "C#"],
  ["c", "C"],
  ["react", "React"],
  ["reactjs", "React"],
  ["react.js", "React"],
  ["next.js", "Next.js"],
  ["nextjs", "Next.js"],
  ["angular", "Angular"],
  ["vue", "Vue.js"],
  ["vuejs", "Vue.js"],
  ["html", "HTML5"],
  ["html5", "HTML5"],
  ["css", "CSS3"],
  ["css3", "CSS3"],
  ["tailwind", "Tailwind CSS"],
  ["tailwindcss", "Tailwind CSS"],
  ["tailwind css", "Tailwind CSS"],
  ["node", "Node.js"],
  ["nodejs", "Node.js"],
  ["node.js", "Node.js"],
  ["express", "Express.js"],
  ["expressjs", "Express.js"],
  ["express.js", "Express.js"],
  ["django", "Django"],
  ["flask", "Flask"],
  ["fastapi", "FastAPI"],
  ["spring", "Spring Boot"],
  ["spring boot", "Spring Boot"],
  ["springboot", "Spring Boot"],
  ["rest api", "REST API"],
  ["restful api", "REST API"],
  ["graphql", "GraphQL"],
  ["postgres", "PostgreSQL"],
  ["postgresql", "PostgreSQL"],
  ["psql", "PostgreSQL"],
  ["mysql", "MySQL"],
  ["mongodb", "MongoDB"],
  ["mongo", "MongoDB"],
  ["sql", "SQL"],
  ["redis", "Redis"],
  ["firebase", "Firebase"],
  ["aws", "AWS"],
  ["gcp", "Google Cloud"],
  ["google cloud", "Google Cloud"],
  ["azure", "Azure"],
  ["docker", "Docker"],
  ["kubernetes", "Kubernetes"],
  ["k8s", "Kubernetes"],
  ["git", "Git"],
  ["github", "GitHub"],
  ["ci/cd", "GitLab CI/CD"],
  ["gitlab", "GitLab CI/CD"],
  ["linux", "Linux"],
  ["machine learning", "Machine Learning"],
  ["ml", "Machine Learning"],
  ["deep learning", "Deep Learning"],
  ["scikit-learn", "Scikit-learn"],
  ["sklearn", "Scikit-learn"],
  ["pandas", "Pandas"],
  ["numpy", "NumPy"],
  ["tensorflow", "TensorFlow"],
  ["pytorch", "PyTorch"],
  ["nlp", "NLP"],
  ["power bi", "Power BI"],
  ["tableau", "Tableau"],
  ["dsa", "Data Structures & Algorithms"],
  ["data structures", "Data Structures & Algorithms"],
  ["data structures & algorithms", "Data Structures & Algorithms"],
  ["oop", "OOP"],
  ["oops", "OOP"],
  ["dbms", "DBMS"],
  ["operating systems", "Operating Systems"],
  ["computer networks", "Computer Networks"],
  ["postman", "Postman"],
  ["figma", "Figma"],
]);

const LEARNING_TOPICS = {
  Python: [
    "Data structures, slicing & comprehensions",
    "OOP, modules & virtual environments",
    "Exception handling & file I/O",
    "Building REST APIs or automation scripts",
  ],
  Java: [
    "Core Java OOP & Collections Framework",
    "Exception handling & multithreading",
    "Streams & Java 8+ features",
    "JDBC / Spring Boot fundamentals",
  ],
  JavaScript: [
    "ES6+ syntax, closures & scope",
    "Promises, async/await & fetch API",
    "DOM manipulation & event handling",
    "Array methods & modular code",
  ],
  TypeScript: [
    "Static types, interfaces & type aliases",
    "Generics & union/intersection types",
    "Typing React components or Express handlers",
  ],
  React: [
    "JSX, components, props & conditional rendering",
    "useState, useEffect & custom hooks",
    "React Router navigation & protected routes",
    "REST API integration & form state management",
  ],
  "Node.js": [
    "Event loop, async I/O & modules",
    "File system, streams & environment variables",
    "Building HTTP/REST servers",
  ],
  "Express.js": [
    "Routing, controllers & middleware pipeline",
    "JWT authentication & role authorization",
    "Request validation & centralized error handling",
  ],
  Django: [
    "Models, migrations & Django ORM",
    "Views, URLs & Django REST Framework",
    "Authentication & serializers",
  ],
  FastAPI: [
    "Path/query parameters & Pydantic models",
    "Async endpoints & dependency injection",
    "File uploads & OpenAPI documentation",
  ],
  "Spring Boot": [
    "Dependency injection & Spring annotations",
    "Spring Data JPA & REST controllers",
    "Validation & Spring Security basics",
  ],
  SQL: [
    "SELECT, WHERE, GROUP BY & HAVING",
    "INNER, LEFT & self JOINs",
    "Subqueries, CTEs & window functions",
  ],
  PostgreSQL: [
    "Relational schema design & foreign keys",
    "JOINs, aggregations & JSONB queries",
    "Indexing (B-Tree/GIN) & transactions",
  ],
  MySQL: [
    "Joins, constraints & normalization",
    "Indexes & query execution plans",
    "Stored procedures & transactions",
  ],
  MongoDB: [
    "Document modeling & BSON types",
    "CRUD queries & aggregation pipelines",
    "Indexing & Mongoose schemas",
  ],
  Docker: [
    "Images vs containers & Docker CLI",
    "Writing multi-stage Dockerfiles",
    "Docker Compose for backend + DB stacks",
  ],
  AWS: [
    "IAM users, roles & security groups",
    "EC2 compute, S3 storage & RDS databases",
    "Deploying web apps & monitoring logs",
  ],
  Git: [
    "Branching, merging & resolving conflicts",
    "Rebase, stash & clean commit history",
    "Pull requests & team Git workflows",
  ],
  "Machine Learning": [
    "Supervised vs unsupervised learning",
    "Train/test split, cross-validation & overfitting",
    "Precision, recall, F1-score & confusion matrix",
  ],
  "Scikit-learn": [
    "Preprocessing, pipelines & TF-IDF vectorizers",
    "Classification & regression estimators",
    "Model evaluation metrics",
  ],
  "Data Structures & Algorithms": [
    "Arrays, strings, hashing & two pointers",
    "Stacks, queues, linked lists & recursion",
    "Trees, graphs, BFS/DFS & dynamic programming",
  ],
  OOP: [
    "Encapsulation, inheritance, polymorphism & abstraction",
    "SOLID principles & composition vs inheritance",
  ],
  DBMS: [
    "ER modeling & 1NF/2NF/3NF normalization",
    "ACID properties, concurrency & locking",
    "B+ trees & indexing",
  ],
  "REST API": [
    "HTTP methods, status codes & idempotency",
    "Stateless JWT auth & pagination",
    "API testing with Postman",
  ],
};

export function normalizeSkillName(rawSkill) {
  const cleaned = String(rawSkill || "").trim();
  if (!cleaned) return "";
  return SKILL_ALIASES.get(cleaned.toLowerCase()) || cleaned;
}

export function normalizeSkillList(skills) {
  if (!Array.isArray(skills)) return [];
  const seen = new Set();
  const normalized = [];

  for (const item of skills) {
    const canonical = normalizeSkillName(item);
    if (!canonical) continue;
    const key = canonical.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      normalized.push(canonical);
    }
  }
  return normalized;
}

export function getSuggestedTopicsForSkill(skill) {
  const canonical = normalizeSkillName(skill);
  if (LEARNING_TOPICS[canonical]) {
    return LEARNING_TOPICS[canonical];
  }
  return [
    `Core fundamentals & syntax of ${canonical}`,
    `Common interview questions on ${canonical}`,
    `Build a hands-on mini-project using ${canonical}`,
  ];
}

/**
 * Checks a student's academic profile against a drive's eligibility rules.
 */
export function evaluateEligibility(student, drive) {
  const reasons = [];

  const cgpa =
    student.graduation_cgpa !== null && student.graduation_cgpa !== undefined
      ? Number(student.graduation_cgpa)
      : null;

  if (cgpa === null || !student.branch) {
    reasons.push("Academic profile incomplete (branch or CGPA missing)");
  }

  const minCgpa = Number(drive.min_cgpa || 0);
  if (minCgpa > 0 && cgpa !== null && cgpa < minCgpa) {
    reasons.push(`CGPA ${cgpa} is below minimum ${minCgpa}`);
  }

  const minTenth = Number(drive.min_tenth_percent || 0);
  if (minTenth > 0) {
    const tenth =
      student.tenth_percent !== null && student.tenth_percent !== undefined
        ? Number(student.tenth_percent)
        : null;
    if (tenth === null) {
      reasons.push(`10th percentage missing (minimum ${minTenth}% required)`);
    } else if (tenth < minTenth) {
      reasons.push(`10th ${tenth}% is below minimum ${minTenth}%`);
    }
  }

  const minTwelfth = Number(drive.min_twelfth_percent || 0);
  if (minTwelfth > 0) {
    const twelfth =
      student.twelfth_percent !== null && student.twelfth_percent !== undefined
        ? Number(student.twelfth_percent)
        : null;
    if (twelfth === null) {
      reasons.push(`12th percentage missing (minimum ${minTwelfth}% required)`);
    } else if (twelfth < minTwelfth) {
      reasons.push(`12th ${twelfth}% is below minimum ${minTwelfth}%`);
    }
  }

  const maxBacklogs = Number(drive.max_backlogs ?? 0);
  const studentBacklogs = Number(student.active_backlogs ?? 0);
  if (studentBacklogs > maxBacklogs) {
    reasons.push(
      `${studentBacklogs} active backlog(s) exceeds maximum allowed ${maxBacklogs}`
    );
  }

  const allowedBranches = Array.isArray(drive.allowed_branches)
    ? drive.allowed_branches.map((b) => String(b).trim()).filter(Boolean)
    : [];
  if (allowedBranches.length > 0 && student.branch) {
    const branchLower = String(student.branch).trim().toLowerCase();
    const allowedSet = new Set(allowedBranches.map((b) => b.toLowerCase()));
    if (!allowedSet.has(branchLower)) {
      reasons.push(
        `Branch '${student.branch}' is not in allowed branches (${allowedBranches.join(", ")})`
      );
    }
  }

  const allowedYears = Array.isArray(drive.allowed_graduation_years)
    ? drive.allowed_graduation_years.map(Number).filter((y) => !Number.isNaN(y))
    : [];
  if (allowedYears.length > 0) {
    const studentYear = Number(student.graduation_year);
    if (!student.graduation_year || !allowedYears.includes(studentYear)) {
      reasons.push(
        `Passing year ${student.graduation_year || "N/A"} is not in allowed years (${allowedYears.join(", ")})`
      );
    }
  }

  return {
    eligible: reasons.length === 0,
    reasons,
  };
}

/**
 * Compares student's AI-extracted skills against a drive's required skills.
 */
export function evaluateSkillMatch(studentSkills, driveRequiredSkills) {
  const normalizedStudent = normalizeSkillList(studentSkills);
  const normalizedRequired = normalizeSkillList(driveRequiredSkills);

  const studentSet = new Set(normalizedStudent.map((s) => s.toLowerCase()));

  const matchedSkills = normalizedRequired.filter((req) =>
    studentSet.has(req.toLowerCase())
  );
  const missingSkills = normalizedRequired.filter(
    (req) => !studentSet.has(req.toLowerCase())
  );

  const matchPercentage = normalizedRequired.length
    ? Math.round((matchedSkills.length / normalizedRequired.length) * 100)
    : 100;

  const suggestedTopics = missingSkills.map((skill) => ({
    skill,
    topics: getSuggestedTopicsForSkill(skill),
  }));

  return {
    matchPercentage,
    matchedSkills,
    missingSkills,
    suggestedTopics,
  };
}

/**
 * Full evaluation combining eligibility rules + skill match & gap analysis.
 */
export function evaluateStudentForDrive(student, drive) {
  const eligibility = evaluateEligibility(student, drive);
  const skillMatch = evaluateSkillMatch(student.skills || [], drive.required_skills || []);

  return {
    ...eligibility,
    ...skillMatch,
  };
}
