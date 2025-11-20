# Documentation Index

## 📚 Quick Navigation

Welcome to the VO2 Analyzer documentation! This index helps you find exactly what you need.

---

## 🚀 **START HERE** (Choose Your Path)

### 👤 I'm New to This Project
1. Read: **[README.md](./README.md)** (5 min overview)
2. Then: **[SETUP.md](./SETUP.md)** (installation)
3. Then: Try it out!

### 👨‍💻 I'm a Developer
1. Read: **[SETUP.md](./SETUP.md)** (dev workflow)
2. Read: **[ARCHITECTURE.md](./ARCHITECTURE.md)** (understand the pipeline)
3. Reference: **[REFERENCE.md](./REFERENCE.md)** (formulas & types)
4. Code: Look at `src/app/actions.ts` and components

### 🤖 I'm an AI Assistant/Agent
1. Read: **[.github/copilot-instructions.md](./.github/copilot-instructions.md)** (patterns)
2. Reference: **[REFERENCE.md](./REFERENCE.md)** (types & formulas)
3. Deep-dive: **[ARCHITECTURE.md](./ARCHITECTURE.md)** (understand context)

### 📊 I'm a Data Scientist
1. Read: **[ARCHITECTURE.md](./ARCHITECTURE.md)** → Phase 4
2. Reference: **[REFERENCE.md](./REFERENCE.md)** → Formulas section
3. Code: Look at `calculateAnalysis()` in `src/app/actions.ts`

### 🔧 I'm DevOps/Deployment
1. Read: **[SETUP.md](./SETUP.md)** → Deployment section
2. Check: `.env.local.example` for environment setup
3. Check: `apphosting.yaml` for Firebase config

### ❓ I Have a Specific Question
- **"How do I get started?"** → SETUP.md
- **"How does data flow through the app?"** → ARCHITECTURE.md
- **"What components exist?"** → COMPONENTS.md
- **"What's the formula for X?"** → REFERENCE.md
- **"What are the coding patterns?"** → .github/copilot-instructions.md
- **"Something isn't working"** → SETUP.md (Troubleshooting section)

---

## 📄 File Reference Guide

### README.md
**Purpose**: Project overview and quick start  
**Length**: ~200 lines  
**Best for**: Understanding what the app does, success criteria  
**Key sections**:
- What the app does
- Quick start (5 steps)
- Documentation map
- Next steps

---

### SETUP.md
**Purpose**: Installation and development workflow  
**Length**: ~300 lines  
**Best for**: Getting up and running locally  
**Key sections**:
- Installation (npm, env, config)
- Two-terminal development workflow
- Available scripts
- Common tasks (add chart, add AI flow)
- Troubleshooting
- Deployment info

---

### ARCHITECTURE.md
**Purpose**: Complete technical pipeline breakdown  
**Length**: ~450 lines  
**Best for**: Understanding HOW the app works  
**Key sections**:
- Phase 1: File Input & Encoding
- Phase 2: AI Extraction (with Zod schemas)
- Phase 3: Initial Structuring
- Phase 4: Statistical Analysis (Frayn equations, median aggregation)
- Phase 5: Visualization
- Data structure hierarchy
- Error handling strategy
- Performance considerations

---

### COMPONENTS.md
**Purpose**: Component inventory and what was created  
**Length**: ~300 lines  
**Best for**: Quick reference of what exists  
**Key sections**:
- Existing components (all verified)
- Created documentation files
- What's ready to use (all 5 phases)
- Data flow visualization
- Learning resources by role
- Common issues & fixes

---

### REFERENCE.md
**Purpose**: Quick lookup for formulas, types, patterns  
**Length**: ~400 lines  
**Best for**: Developers needing specific syntax  
**Key sections**:
- Data type hierarchy (complete structure)
- Key formulas (unit conversions, Frayn, aggregation)
- Server action signatures
- Component props
- File imports map
- Constants & configuration
- Development workflow
- Error handling pattern
- Genkit AI flow pattern
- Testing checklist

---

### .github/copilot-instructions.md
**Purpose**: AI coding agent guidelines  
**Length**: ~400 lines  
**Best for**: AI agents, ensuring consistent patterns  
**Key sections**:
- Project overview & architecture
- Complete data flow description
- Genkit AI flow pattern (template)
- Server actions pattern
- Data transformation pipeline
- UI component patterns
- Type safety guidelines
- Common tasks for AI agents
- Domain-specific notes
- File organization reference

---

### .env.local.example
**Purpose**: Environment configuration template  
**Length**: ~25 lines  
**Best for**: Setting up environment  
**Key content**:
- GEMINI_API_KEY (required)
- Firebase config (optional)
- Application config (optional)
- Notes and usage

---

### DELIVERY.md
**Purpose**: Project completion summary  
**Length**: ~350 lines  
**Best for**: Understanding what was delivered  
**Key sections**:
- Complete feature breakdown
- Documentation provided
- Quality assurance
- Final status
- Checklists

---

## 🔄 Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    PHASE 1: FILE INPUT                      │
│              (vo2-analyzer-app.tsx)                          │
│   Drag-drop → Validate → Base64 encode                       │
└─────────────────────────┬──────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│              PHASE 2: AI EXTRACTION                          │
│      (src/ai/flows/parse-excel-data.ts)                      │
│   Column detection → Unit conversion → Validation            │
│   Input:  Base64 string                                      │
│   Output: {vo2Values[], vco2Values[], hrValues[]}            │
└─────────────────────────┬──────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│         PHASE 3: DATA STRUCTURING                            │
│      (parseVO2Data in actions.ts)                            │
│   Transform → Organize → Validate                           │
│   Input:  Three arrays from AI                              │
│   Output: ParsedData[] {time, vo2, vco2, hr}                │
└─────────────────────────┬──────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│       PHASE 4: STATISTICAL ANALYSIS                          │
│   (calculateAnalysis in actions.ts)                         │
│   ├─ Aggregate: 10-sec intervals, median values             │
│   ├─ Calculate: Frayn equations (fat/CHO)                   │
│   ├─ Summarize: Peak VO2, totals, averages                  │
│   ├─ Zone: 5 HR zones, analyze each                         │
│   └─ Convert: g/min → g/hour for display                    │
│   Input:  ParsedData[]                                      │
│   Output: AnalysisResult {chartData, stats, zones, seq}     │
└─────────────────────────┬──────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│        PHASE 5: VISUALIZATION                               │
│        (React components + Recharts)                        │
│   ├─ UtilizationChart        (time series)                 │
│   ├─ HrUtilizationChart       (zones)                       │
│   ├─ SequentialHrChart        (individual points)           │
│   ├─ StatsCards               (metrics)                     │
│   └─ DataTable                (raw values)                  │
│   Input:  AnalysisResult                                    │
│   Output: Dashboard with interactive charts                 │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔍 How to Find Things

### By Topic
| Topic | File | Section |
|-------|------|---------|
| Getting started | README.md | Quick Start |
| Installation | SETUP.md | Installation |
| Development workflow | SETUP.md | Development Workflow |
| Data pipeline | ARCHITECTURE.md | Complete Data Flow |
| Formulas | REFERENCE.md | Key Formulas |
| Component props | REFERENCE.md | Component Props |
| Error handling | SETUP.md / REFERENCE.md | Error Handling |
| Troubleshooting | SETUP.md | Troubleshooting |
| Coding patterns | .github/copilot-instructions.md | Project-Specific Patterns |
| What was created | COMPONENTS.md | Created Documentation Files |
| What exists | COMPONENTS.md | Existing Components |

### By File Type
| File Type | Files |
|-----------|-------|
| Getting started | README.md, SETUP.md |
| Technical docs | ARCHITECTURE.md, REFERENCE.md |
| Organization | COMPONENTS.md, DELIVERY.md |
| Configuration | .env.local.example |
| AI guidelines | .github/copilot-instructions.md |
| Index | This file (INDEX.md) |

### By Audience
| Audience | Start Here | Then Read | Reference |
|----------|-----------|-----------|-----------|
| New developer | README.md | SETUP.md | ARCHITECTURE.md |
| Backend developer | SETUP.md | ARCHITECTURE.md | REFERENCE.md |
| AI assistant | .github/copilot-instructions.md | ARCHITECTURE.md | REFERENCE.md |
| Data scientist | ARCHITECTURE.md (Phase 4) | REFERENCE.md (Formulas) | src/app/actions.ts |
| DevOps | SETUP.md | .env.local.example | apphosting.yaml |

---

## 🎯 Common Tasks & Where to Find Instructions

| Task | File | Section |
|------|------|---------|
| Install locally | SETUP.md | Installation |
| Start development | SETUP.md | Development Workflow |
| Add new chart | SETUP.md | Common Tasks → Adding New Chart Type |
| Add AI flow | SETUP.md | Common Tasks → Adding AI Flow |
| Fix AI test failure | SETUP.md | Troubleshooting |
| Deploy to Firebase | SETUP.md | Deployment |
| Understand data flow | ARCHITECTURE.md | Complete Data Flow |
| Look up formula | REFERENCE.md | Key Formulas |
| Find component props | REFERENCE.md | Component Props |
| See code patterns | .github/copilot-instructions.md | Project-Specific Patterns |

---

## 📚 Learning Paths

### Path 1: Complete Understanding (2-3 hours)
1. README.md (5 min) - Overview
2. SETUP.md (20 min) - Installation & workflow
3. ARCHITECTURE.md (45 min) - Technical deep-dive
4. REFERENCE.md (30 min) - Formulas & types
5. Code exploration (60 min) - Walk through src/

### Path 2: Quick Start Only (15 minutes)
1. README.md (5 min)
2. SETUP.md (10 min)
3. Start coding!

### Path 3: Data Pipeline Deep-Dive (90 minutes)
1. ARCHITECTURE.md (45 min) - Read completely
2. REFERENCE.md (20 min) - Formulas section
3. src/app/actions.ts (25 min) - Walk through code

### Path 4: AI Agent Guidance (30 minutes)
1. .github/copilot-instructions.md (20 min)
2. REFERENCE.md (10 min) - Types & patterns section

---

## ⚡ Fastest Route to Development

1. **5 min**: Read README.md
2. **5 min**: Copy `.env.local.example` to `.env.local`, add API key
3. **2 min**: Run `npm install`
4. **2 min**: Start two terminals with `npm run dev` and `npm run genkit:watch`
5. **1 min**: Open http://localhost:9002
6. **Done!** 👍

Total: ~15 minutes to see the app running

---

## 🔑 Key Files You'll Need

### For Setup
- `.env.local.example` - Copy and add your API key
- `SETUP.md` - Follow installation steps

### For Development
- `src/app/actions.ts` - Where server logic lives
- `src/components/vo2-analyzer-app.tsx` - Main component
- `src/ai/flows/` - AI prompts

### For Reference
- `REFERENCE.md` - Formulas & types
- `.github/copilot-instructions.md` - Patterns & conventions
- `ARCHITECTURE.md` - How everything works

---

## 📞 Quick Help

**Problem?** → Check SETUP.md → Troubleshooting section

**Lost?** → Read README.md first

**Need technical details?** → ARCHITECTURE.md

**Need syntax?** → REFERENCE.md

**Coding patterns?** → .github/copilot-instructions.md

---

## ✅ Verification Checklist

As you work through the documentation:

- [ ] Read README.md (understand what app does)
- [ ] Follow SETUP.md (get it running)
- [ ] Click "Run AI Test" (verify setup)
- [ ] Reference ARCHITECTURE.md (understand pipeline)
- [ ] Look at REFERENCE.md (know the formulas)
- [ ] Review code patterns in .github/copilot-instructions.md
- [ ] Upload test file (verify full pipeline)
- [ ] See results (visualize the data)
- [ ] Success! 🎉

---

## 🎓 Documentation Quality

All documentation includes:
- ✅ Clear examples
- ✅ Step-by-step instructions
- ✅ Code snippets where relevant
- ✅ Troubleshooting guides
- ✅ Visual diagrams
- ✅ Cross-references
- ✅ Quick lookup sections
- ✅ Multiple entry points for different audiences

---

## 📊 Documentation Statistics

| Document | Lines | Purpose | Audience |
|----------|-------|---------|----------|
| README.md | ~300 | Overview & quick start | Everyone |
| SETUP.md | ~300 | Installation & dev workflow | Developers |
| ARCHITECTURE.md | ~450 | Technical pipeline | All technical roles |
| REFERENCE.md | ~400 | Formulas & types | Developers |
| COMPONENTS.md | ~300 | Inventory & verification | Project mgrs |
| .github/copilot-instructions.md | ~400 | AI guidelines | AI agents |
| DELIVERY.md | ~350 | Completion summary | Project stakeholders |
| **This index (INDEX.md)** | ~300 | Navigation guide | Everyone |

**Total**: ~2,500 lines of comprehensive documentation

---

## 🚀 You're Ready!

Everything is documented, organized, and ready to use.

**Next step**: Pick your path above and start reading! →

---

*Last Updated: November 20, 2025*
*Status: Complete ✅*
