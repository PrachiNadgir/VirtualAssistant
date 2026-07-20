const roles = [
  "Software Engineer", "Frontend Developer", "Backend Developer", "Full Stack Developer", "React Developer",
  "Angular Developer", "Vue Developer", "Node.js Developer", "Python Developer", "Java Developer",
  "C++ Developer", ".NET Developer", "Mobile App Developer", "Flutter Developer", "Android Developer",
  "iOS Developer", "DevOps Engineer", "Cloud Engineer", "AI Engineer", "Machine Learning Engineer",
  "Data Scientist", "Data Engineer", "Cyber Security Analyst", "Ethical Hacker", "SOC Analyst",
  "Network Engineer", "QA Engineer", "Automation Tester", "Manual Tester", "Database Administrator",
  "System Administrator", "Site Reliability Engineer", "UI/UX Developer",
];

const topicCatalog = {
  programming: ["C", "C++", "Java", "Python", "JavaScript", "TypeScript", "memory", "concurrency", "error handling"],
  oops: ["encapsulation", "polymorphism", "inheritance", "composition", "SOLID", "design patterns"],
  dsa: ["arrays", "strings", "hash maps", "linked lists", "stacks", "queues", "trees", "graphs", "dynamic programming"],
  os: ["processes", "threads", "deadlocks", "scheduling", "virtual memory", "file systems"],
  dbms: ["normalization", "transactions", "indexes", "locking", "replication", "sharding"],
  sql: ["joins", "aggregation", "window functions", "query plans", "constraints", "isolation levels"],
  networking: ["HTTP", "TCP", "DNS", "TLS", "load balancing", "latency", "CDN"],
  system_design: ["scalability", "availability", "caching", "queues", "rate limiting", "observability", "tradeoffs"],
  web: ["REST APIs", "authentication", "JWT", "OAuth", "sessions", "CORS", "performance"],
  frontend: ["React", "Next.js", "state management", "rendering", "accessibility", "bundling", "UI testing"],
  backend: ["Node.js", "Express", "Spring Boot", "FastAPI", "Django", "Flask", "API design", "background jobs"],
  cloud: ["AWS", "Azure", "GCP", "Docker", "Kubernetes", "CI/CD", "Linux", "infrastructure as code"],
  security: ["OWASP", "encryption", "hashing", "XSS", "SQL injection", "threat modeling", "secrets"],
  ai: ["machine learning", "LLMs", "prompt engineering", "evaluation", "embeddings", "RAG", "model drift"],
  testing: ["unit testing", "integration testing", "automation", "manual testing", "debugging", "code quality"],
};

const roleTopicMap = {
  "Frontend Developer": ["frontend", "web", "programming", "testing", "system_design"],
  "React Developer": ["frontend", "web", "programming", "testing", "system_design"],
  "Angular Developer": ["frontend", "web", "programming", "testing", "system_design"],
  "Vue Developer": ["frontend", "web", "programming", "testing", "system_design"],
  "Backend Developer": ["backend", "dbms", "sql", "web", "system_design", "security", "cloud"],
  "Node.js Developer": ["backend", "programming", "dbms", "web", "system_design", "security"],
  "Python Developer": ["programming", "backend", "dbms", "testing", "ai"],
  "Java Developer": ["programming", "oops", "backend", "dbms", "system_design"],
  "C++ Developer": ["programming", "oops", "dsa", "os", "system_design"],
  ".NET Developer": ["programming", "oops", "backend", "dbms", "cloud"],
  "Full Stack Developer": ["frontend", "backend", "dbms", "web", "system_design", "cloud"],
  "DevOps Engineer": ["cloud", "os", "networking", "security", "system_design"],
  "Cloud Engineer": ["cloud", "networking", "security", "system_design", "os"],
  "Site Reliability Engineer": ["cloud", "os", "networking", "system_design", "testing"],
  "AI Engineer": ["ai", "programming", "backend", "system_design", "cloud"],
  "Machine Learning Engineer": ["ai", "programming", "dsa", "system_design", "cloud"],
  "Data Scientist": ["ai", "sql", "programming", "testing", "system_design"],
  "Data Engineer": ["dbms", "sql", "cloud", "programming", "system_design"],
  "Cyber Security Analyst": ["security", "networking", "os", "web", "cloud"],
  "Ethical Hacker": ["security", "networking", "os", "web", "programming"],
  "SOC Analyst": ["security", "networking", "os", "cloud", "testing"],
  "Network Engineer": ["networking", "os", "cloud", "security", "system_design"],
  "QA Engineer": ["testing", "programming", "web", "dbms", "system_design"],
  "Automation Tester": ["testing", "programming", "web", "cloud", "dbms"],
  "Manual Tester": ["testing", "web", "dbms", "security"],
  "Database Administrator": ["dbms", "sql", "os", "security", "cloud"],
  "System Administrator": ["os", "networking", "cloud", "security", "testing"],
  "Mobile App Developer": ["programming", "web", "testing", "system_design", "security"],
  "Flutter Developer": ["programming", "web", "testing", "system_design", "security"],
  "Android Developer": ["programming", "oops", "testing", "system_design", "security"],
  "iOS Developer": ["programming", "oops", "testing", "system_design", "security"],
  "UI/UX Developer": ["frontend", "testing", "web", "system_design"],
};

const codingCategories = ["Arrays", "Strings", "HashMap", "Linked List", "Stack", "Queue", "Tree", "Binary Search Tree", "Heap", "Graph", "Recursion", "Backtracking", "Sliding Window", "Greedy", "Binary Search", "Trie", "Dynamic Programming"];
const companyStyles = ["Google", "Microsoft", "Amazon", "Meta", "Apple", "Netflix", "TCS", "Infosys", "Wipro", "Cognizant", "Accenture", "Deloitte", "Capgemini", "IBM", "Oracle", "Zoho", "Adobe", "Flipkart"];

module.exports = { roles, topicCatalog, roleTopicMap, codingCategories, companyStyles };

