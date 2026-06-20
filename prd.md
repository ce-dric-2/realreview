# RealReview - Product Requirements Document (PRD)

**Document Version**: 1.1  
**Last Updated**: 2026-06-20  
**Status**: Active Development — Phase 0 MVP Complete, Phase 1 Planned

---

## 1. Executive Summary

**RealReview** is an AI-powered review aggregation and analysis platform that collects authentic user reviews from Korean online communities (DC Inside, Clien) and filters out advertising, viral marketing, and inauthentic content using GitHub Copilot SDK. The platform provides real-time community sentiment analysis, allowing users to make informed purchase decisions based on genuine user feedback.

---

## 2. Product Vision & Goals

### Vision
To be the **most trusted source of authentic user reviews** by leveraging AI-powered filtering to eliminate marketing noise and surface genuine community opinions.

### Primary Goals
1. **Collect Reviews at Scale** — Aggregate reviews from multiple Korean communities (DC Inside, Clien) in real-time
2. **Filter Authenticity** — Use AI to detect and remove ads, viral marketing, and inauthentic posts
3. **Analyze Sentiment** — Generate real-time sentiment scores and key talking points
4. **Enable Conversation** — Allow users to ask follow-up questions about reviews via AI chat
5. **Fast Delivery** — Cache results to provide near-instant responses to repeated searches

---

## 3. User Personas & Use Cases

### Persona 1: Curious Shopper
- **Goal**: Find authentic opinions before making a purchase
- **Pain Point**: Drowning in fake reviews and marketing on search results
- **Success**: Gets honest, community-vetted feedback within seconds

### Persona 2: Product Manager / Researcher
- **Goal**: Understand real market sentiment for competitive products
- **Pain Point**: Manual community monitoring is time-consuming
- **Success**: Sees aggregated, AI-summarized opinions across multiple sources

### Persona 3: Community Member
- **Goal**: Contribute genuine feedback and see it reflected in analysis
- **Pain Point**: Real feedback gets lost among ads
- **Success**: Real opinions are surfaced and highlighted

### Use Cases
| # | Use Case | Actor | Steps | Success Criteria |
|---|----------|-------|-------|------------------|
| 1 | Search for Product Reviews | Shopper | 1. Enter product name 2. Select specific variant 3. View results | Returns 10+ real reviews in <30s |
| 2 | Understand Community Sentiment | PM | 1. Search 2. View AI summary + pros/cons 3. Sort by relevance/comments | Sees clear sentiment trend + key talking points |
| 3 | Ask Follow-Up Questions | Shopper | 1. View results 2. Ask question in chat 3. Get AI answer grounded in reviews | Gets answer backed by actual community feedback |
| 4 | Compare Product Variants | Shopper | 1. Search "iPhone 16 Pro" 2. Confirm exact variant 3. See variant-specific reviews | Results filtered to chosen variant |

---

## 4. Core Features

### 4.1 Multi-Community Review Collection
- **Supported Communities**: DC Inside (디시인사이드), Clien (클리앙)
- **Search**: Real-time keyword search across communities
- **Parsing**: Extracts post title, body, comments, author, date, board name
- **Fallback Handling**: Graceful degradation if a community is unavailable
- **Rate Limiting**: Respectful HTTP requests, no aggressive scraping

### 4.2 Product Identification & Disambiguation
- **Auto-Detection**: Identifies product names and variants (e.g., "iPhone 16" → "iPhone 16 Pro", "iPhone 16 Plus")
- **User Confirmation**: Shows variants and asks user to confirm before searching
- **Fallback**: If identification fails, searches as typed (permissive UX)

### 4.3 AI-Powered Filtering & Analysis
- **Virality Detection**: Identifies suspicious patterns (all-caps, excessive emojis, repetitive phrases)
- **Sentiment Scoring**: Analyzes tone of each review (-1 to +1 scale)
- **Key Talking Points**: Extracts 3–5 top pros and cons mentioned across reviews
- **Fake Review Detection**: Flags likely ads, marketing content, spam
- **AI Chat**: Users ask follow-up questions; AI answers grounded in actual review content

### 4.4 Caching & Performance
- **Search Result Caching**: Redis-backed (6-hour TTL)
- **Cache Invalidation**: Manual refresh button available
- **Status Badge**: Shows "⚡ Cached result (previous search)" when serving cache

### 4.5 Multi-Community Filtering
- **Community Toggles**: Users select which communities to search
- **Per-Community Status**: Shows count of reviews per community + error notes
- **Visual Badges**: Community icons and names on each post

### 4.6 Responsive, Accessible UI
- **Design Language**: Ollama monochrome minimal aesthetic (black/white/gray, rounded pills, thin borders)
- **Responsive**: Mobile-first, works on all screen sizes
- **Accessibility**: ARIA labels, semantic HTML, keyboard navigation
- **Auto-Scroll**: Results jump into view automatically as search progresses

---

## 5. Technical Architecture

### 5.1 Tech Stack
- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS 4
- **Backend**: Next.js API Routes (Edge-ready)
- **AI Engine**: GitHub Copilot SDK (local CLI via stdio)
- **Data Fetching**: Axios + node-html-parser (community scraping)
- **Styling**: Tailwind CSS 4 + custom Ollama design tokens
- **Testing**: Vitest (7 test suite passing)
- **Build**: npm/Turbopack (Next.js 16 default)
- **Caching**: Redis (Phase 1)
- **Monitoring**: Application Insights (Phase 1)

### 5.2 API Endpoints
| Endpoint | Method | Input | Output | Purpose |
|----------|--------|-------|--------|---------|
| `/api/identify` | POST | `{ keyword: string }` | `ProductIdentification` | Identify product name + variants |
| `/api/search` | POST | `{ keyword, communities }` | `SearchResult` (posts + AI summary) | Collect reviews + AI analysis |
| `/api/chat` | POST | `{ keyword, question, posts, history }` | `{ answer: string }` | Ask follow-up questions |

### 5.3 Data Models
```typescript
// Post: individual review
Post {
  id: string
  community: 'dcinside' | 'clien'
  title: string
  content: string
  author: string
  date: string
  url: string
  boardName?: string
  comments?: Comment[]
}

// Comment: reply to a post
Comment {
  id: string
  author: string
  content: string
  date: string
}

// AISummary: analysis output
AISummary {
  summary: string
  keyPros: string[]
  keyNegatives: string[]
  sentimentScore: number // -1 to +1
  viralityScore: number  // 0 to 100
}

// SearchResult: full result
SearchResult {
  posts: Post[]
  summary: AISummary
  sources: SourceStatus[]
  cached: boolean
}
```

### 5.4 Deployment Architecture
- **Hosting**: Azure App Service (koreacentral)
- **Container**: Docker (node:20-slim + GitHub CLI + Copilot)
- **Registry**: Azure Container Registry (ACR)
- **Auth**: Managed identity (App Service → ACR pull, no static credentials)
- **Caching**: Azure Cache for Redis (Phase 1)
- **Monitoring**: Application Insights (Phase 1)
- **Env Vars**: `GH_TOKEN` (GitHub Personal Access Token for Copilot)

---

## 6. Feature Roadmap

### Phase 0 (Current MVP - Done ✓)
- [x] Multi-community review collection (DC Inside, Clien)
- [x] Product disambiguation (auto-detect variants)
- [x] AI-powered filtering & sentiment analysis (Copilot SDK)
- [x] Ollama monochrome UI redesign (black/white/gray pills)
- [x] Chat interface for follow-up questions
- [x] Azure deployment infrastructure (Dockerfile, Bicep)

### Phase 1 (Q3 2026 - Production Hardening)
**Priority: HIGH — Focus on reliability, performance, and security**
- [ ] **Redis caching layer** (6-hour TTL, cached searches <2s response time)
- [ ] **Application Insights monitoring** (structured logging, performance metrics, error tracking)
- [ ] **Rate limiting** (per-IP + global, abuse prevention)
- [ ] **GitHub authentication** (optional: user tracking, saved searches for authenticated users)

---

## 7. Success Metrics

### Engagement
- **Search Volume**: Target 1k+ searches/day by month 3
- **Average Result Quality**: 7+/10 (user rating)
- **Chat Engagement**: 15% of users ask follow-up questions

### Performance
- **Search Latency**: <2s (cached), <30s (live collection + AI analysis)
- **Uptime**: 99.5%+
- **API Response Rate**: 95%+ (graceful degradation if a community is down)

### Business
- **User Retention**: 40%+ of users return within 7 days
- **Page Views**: 10k+ unique visitors/month by month 3

---

## 8. Out of Scope (MVP + Phase 1)

### Intentionally Excluded (Community Decision)
- ❌ **Naver Community** (API keys required, user preference: too inconvenient)
- ❌ **Reddit support** (OAuth complexity, excluded from current roadmap)

### Deferred to Future Phases (Post Phase 1)
- ❌ **Historical trend analysis** (track sentiment changes over time — Phase 2+)
- ❌ **Comparison lists** (user-generated A vs B comparisons — Phase 2+)
- ❌ **Email alerts** (saved search notifications — Phase 2+)
- ❌ **Data export** (PDF/CSV download — Phase 2+)
- ❌ **Community leaderboards** (user reputation/rankings — Phase 2+)
- ❌ **Mobile app** (iOS/Android native apps — Phase 3+)
- ❌ **International communities** (Reddit, Trustpilot, Amazon — Phase 3+)
- ❌ **Competitor intelligence dashboard** (Phase 3+)
- ❌ **Review authenticity API** (partner integrations — Phase 3+)

---

## 9. Risk Mitigation

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|-----------|
| Community blocks scraper (IP ban) | High | Medium | Graceful fallback, respectful rate limiting, user feedback loop |
| Copilot SDK unavailable | Low | High | Fallback to generic sentiment heuristics (regex-based); queue for manual review |
| Legal / ToS issues (scraping) | Medium | High | Lawyer review, respect robots.txt, only public-facing content, fair use |
| Poor AI analysis quality | Medium | Medium | Human review loop, user rating feedback, prompt refinement |
| Cold start / slow initial search | High | Low | MIN_LOADING_MS = 1200ms to smooth perception; caching speeds up repeat searches |
| Redis cache outage | Low | Medium | Graceful fallback to live collection; no user-facing errors |
| Rate limit exhaustion | Medium | Low | Queue system + backoff; user notification |

---

## 10. Glossary

| Term | Definition |
|------|------------|
| **Virality Score** | AI-computed likelihood (0–100) that a review is fake/viral (all-caps, spam-like language) |
| **Sentiment Score** | AI-computed sentiment (-1 to +1): -1 = very negative, 0 = neutral, +1 = very positive |
| **Filtering** | Process of identifying and excluding inauthentic reviews (ads, bots, spam) |
| **AI Summary** | Top-level LLM-generated summary: key pros, key negatives, overall sentiment, virality flags |
| **Community** | Korean online forum (DC Inside, Clien) where users post reviews and discussions |
| **Variant** | Specific product version (e.g., iPhone 16 Pro vs iPhone 16 Plus) |
| **Cached Result** | Search result served from Redis cache (6-hour TTL), <2s latency |
| **Rate Limiting** | Mechanism to prevent API abuse; limits requests per IP and globally |

---

## 11. Approval & Sign-Off

| Role | Name | Date | Signature |
|------|------|------|-----------|
| Product Manager | — | 2026-06-20 | — |
| Engineering Lead | — | 2026-06-20 | — |
| Design Lead | — | 2026-06-20 | — |

---

## 12. Document History

| Version | Date | Author | Change |
|---------|------|--------|--------|
| 1.0 | 2026-06-20 | Copilot | Initial PRD creation; Phase 0 MVP scope finalized |
| 1.1 | 2026-06-20 | Copilot | Refined roadmap: Phase 1 high-priority items only; Phase 2+ deferred; Naver/Reddit intentionally excluded |

---

**END OF DOCUMENT**
