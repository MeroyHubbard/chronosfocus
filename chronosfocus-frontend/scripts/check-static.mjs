import * as fs from "fs";
import * as path from "path";

const errors = [];
const warnings = [];

// Check for forbidden patterns
const forbiddenPatterns = [
  { pattern: /getServerSideProps/g, name: "getServerSideProps" },
  { pattern: /getStaticProps.*revalidate/g, name: "ISR with revalidate" },
  { pattern: /export.*runtime.*=.*['"]edge['"]/g, name: "Edge runtime" },
  { pattern: /route\.ts|route\.js/g, name: "API Route handlers" },
  { pattern: /app\/api\//g, name: "app/api directory" },
  { pattern: /pages\/api\//g, name: "pages/api directory" },
  { pattern: /from ['"]next\/headers['"]/g, name: "next/headers import" },
  { pattern: /cookies\(\)/g, name: "cookies() function" },
  { pattern: /from ['"]server-only['"]/g, name: "server-only import" },
  { pattern: /dynamic.*=.*['"]force-dynamic['"]/g, name: "force-dynamic" },
];

// Check for dynamic routes without generateStaticParams
function checkDynamicRoutes(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    
    if (entry.isDirectory()) {
      // Check if directory name contains dynamic segment
      if (entry.name.includes("[") && entry.name.includes("]")) {
        const pageFile = path.join(fullPath, "page.tsx");
        const pageFileTs = path.join(fullPath, "page.ts");
        
        if (fs.existsSync(pageFile) || fs.existsSync(pageFileTs)) {
          // Check for generateStaticParams
          const content = fs.existsSync(pageFile) 
            ? fs.readFileSync(pageFile, "utf-8")
            : fs.readFileSync(pageFileTs, "utf-8");
          
          if (!content.includes("generateStaticParams")) {
            errors.push(
              `Dynamic route ${fullPath} must export generateStaticParams function`
            );
          }
        }
      }
      
      // Recursively check subdirectories
      checkDynamicRoutes(fullPath);
    }
  }
}

// Scan files
function scanDirectory(dir, extensions = [".ts", ".tsx", ".js", ".jsx"]) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    
    if (entry.isDirectory()) {
      // Skip node_modules and .next
      if (entry.name === "node_modules" || entry.name === ".next" || entry.name === "out") {
        continue;
      }
      scanDirectory(fullPath, extensions);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name);
      if (extensions.includes(ext)) {
        const content = fs.readFileSync(fullPath, "utf-8");
        
        // Check for forbidden patterns
        for (const { pattern, name } of forbiddenPatterns) {
          if (pattern.test(content)) {
            errors.push(`Found ${name} in ${fullPath}`);
          }
        }
        
        // Check for browser-only imports in non-client files
        if (!content.includes("'use client'") && !fullPath.includes("node_modules")) {
          const browserOnlyImports = [
            /from ['"]@zama-fhe\/relayer-sdk['"]/g,
            /from ['"]@fhevm\/mock-utils['"]/g,
            /window\./g,
          ];
          
          for (const pattern of browserOnlyImports) {
            if (pattern.test(content) && !content.includes("dynamic import")) {
              warnings.push(
                `Browser-only import in non-client file: ${fullPath}. Consider using dynamic import.`
              );
            }
          }
        }
      }
    }
  }
}

// Main check
const appDir = path.resolve("./app");
const pagesDir = path.resolve("./pages");

if (fs.existsSync(appDir)) {
  scanDirectory(appDir);
  checkDynamicRoutes(appDir);
}

if (fs.existsSync(pagesDir)) {
  scanDirectory(pagesDir);
  checkDynamicRoutes(pagesDir);
}

// Check next.config.ts
const nextConfigPath = path.resolve("./next.config.ts");
if (fs.existsSync(nextConfigPath)) {
  const configContent = fs.readFileSync(nextConfigPath, "utf-8");
  
  if (!configContent.includes("output: 'export'") && !configContent.includes('output: "export"')) {
    errors.push("next.config.ts must include output: 'export'");
  }
  
  if (!configContent.includes("images:") || !configContent.includes("unoptimized: true")) {
    errors.push("next.config.ts must include images: { unoptimized: true }");
  }
  
  if (!configContent.includes("trailingSlash: true")) {
    errors.push("next.config.ts must include trailingSlash: true");
  }
}

// Report results
if (errors.length > 0) {
  console.error("\n❌ Static Export Check Failed:\n");
  errors.forEach((error) => console.error(`  - ${error}`));
  process.exit(1);
}

if (warnings.length > 0) {
  console.warn("\n⚠️  Warnings:\n");
  warnings.forEach((warning) => console.warn(`  - ${warning}`));
}

console.log("\n✅ Static export check passed!\n");
process.exit(0);




