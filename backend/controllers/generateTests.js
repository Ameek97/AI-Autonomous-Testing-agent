const axios = require("axios");
const pool = require("../db/connections");
const { GoogleGenAI, Type } = require("@google/genai");
const { randomUUID } = require("crypto");

// Save generated test cases to PostgreSQL
const saveToDb = async (testCases, repoId, repo) => {
  for (const testCase of testCases) {
    await pool.query(
      `INSERT INTO test_cases (
        user_id, repo_id, repo_name, repo_owner, branch,
        title, description, type, priority, target_route,
        target_files, expected_result, status
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7,
        $8, $9, $10, $11::jsonb, $12, $13
      )`,
      [
        repo.userId,
        repoId,
        repo.name,
        repo.owner,
        repo.branch,
        testCase.title,
        testCase.description,
        testCase.type,
        testCase.priority,
        testCase.targetRoute,
        JSON.stringify(testCase.targetFiles),
        testCase.expectedResult,
        "generated",
      ]
    );
    console.log("[GenerateTests:9] Inserted test case", {
      repoId,
      title: testCase.title,
    });
  }
};

// Get the user's GitHub access token
const getUserToken = async (userId) => {
  const result = await pool.query(
    `SELECT github_access_token
     FROM users
     WHERE id = $1`,
    [userId]
  );

  if (result.rows.length === 0 || !result.rows[0].github_access_token) {
    throw new Error("GitHub access token not found");
  }

  return result.rows[0].github_access_token;
};

// Get repository details from PostgreSQL
const getrepo = async (repoId) => {
  const result = await pool.query(
    `SELECT id, name, full_name, default_branch, user_id
     FROM repositories
     WHERE github_id = $1`,
    [repoId]
  );

  if (result.rows.length === 0) {
    throw new Error("Repository not found");
  }

  const repository = result.rows[0];

  return {
    id: repository.id,
    owner: repository.full_name.split("/")[0],
    name: repository.name,
    branch: repository.default_branch,
    userId: repository.user_id,
  };
};

// Get the repository file tree from GitHub
const getrepostructure = async (owner, repo, branch, token) => {
  const response = await axios.get(
    `https://api.github.com/repos/${owner}/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      },
    }
  );

  return response.data.tree;
};

// Get the content of a file from GitHub
const getFileContent = async (owner, repo, path, branch, token) => {
  const response = await axios.get(
    `https://api.github.com/repos/${owner}/${repo}/contents/${path
      .split("/")
      .map(encodeURIComponent)
      .join("/")}?ref=${encodeURIComponent(branch)}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      },
    }
  );

  if (!response.data.content) {
    console.error(`No content found for file: ${path}`);
    throw new Error(`Could not read file: ${path}`);
  }

  const content = Buffer.from(
    response.data.content,
    "base64"
  ).toString("utf-8");

  return {
    path,
    content,
  };
};

// Filter useful files from the repository tree
const filterRepoTree = (repotree) => {
  const allowedExtensions = [
    ".js",
    ".jsx",
    ".ts",
    ".tsx",
    ".json",
    ".md",
  ];

  const ignoredPaths = [
    "node_modules/",
    ".next/",
    "dist/",
    "build/",
    ".git/",
    "coverage/",
    "public/",
    "package-lock.json",
    "yarn.lock",
    "pnpm-lock.yaml",
  ];

  return repotree.filter((file) => {
    if (file.type !== "blob") return false;

    if (
      ignoredPaths.some(
        (path) =>
          file.path === path.replace(/\/$/, "") ||
          file.path.includes(path)
      )
    ) {
      return false;
    }

    return allowedExtensions.some((ext) => file.path.endsWith(ext));
  });
};





// Generate test cases
const generationQueue = require("../queues/generationQueue");

const generateTests = async (req, res) => {
    try {
        const repoId = req.body?.repo?.id;
        const userId = req.user.id;

        if (!repoId) {
            return res.status(400).json({
                message: "Repository ID is required" }); }

        const job = await generationQueue.add("generate-tests", {
                                                                 repoId,
                                                                 userId },
                                                                 {jobId: randomUUID()} );// create a random id for each job, not incrementing defualt one

        return res.status(202).json({
            message: "Test case generation initiated",
            jobId: job.id,
            status: "queued" } );

    } catch (error) {
        console.error("Failed to enqueue generation job:", error.message);

        return res.status(500).json({
            message: "Failed to initiate test case generation" });  }
};

module.exports = generateTests;

