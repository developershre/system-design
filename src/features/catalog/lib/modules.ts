import type { DesignDetailLevel, GroupColorId, ModuleType } from '../../../types/design.ts'

export const GROUP_COLOR_META: Record<
  GroupColorId,
  {
    label: string
    strokeHex: string
    fillRgba: string
    darkFillRgba: string
    threeHex: number
    pillClass: string
    swatchClass: string
  }
> = {
  indigo: {
    label: 'Indigo',
    strokeHex: '#4F46E5',
    fillRgba: 'rgba(99, 102, 241, 0.08)',
    darkFillRgba: 'rgba(99, 102, 241, 0.14)',
    threeHex: 0x6366f1,
    pillClass: 'border-indigo-500/60 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300',
    swatchClass: 'bg-indigo-500',
  },
  emerald: {
    label: 'Emerald',
    strokeHex: '#059669',
    fillRgba: 'rgba(16, 185, 129, 0.08)',
    darkFillRgba: 'rgba(16, 185, 129, 0.14)',
    threeHex: 0x10b981,
    pillClass: 'border-emerald-500/60 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
    swatchClass: 'bg-emerald-500',
  },
  sky: {
    label: 'Sky',
    strokeHex: '#0284C7',
    fillRgba: 'rgba(14, 165, 233, 0.08)',
    darkFillRgba: 'rgba(14, 165, 233, 0.14)',
    threeHex: 0x0ea5e9,
    pillClass: 'border-sky-500/60 bg-sky-500/15 text-sky-700 dark:text-sky-300',
    swatchClass: 'bg-sky-500',
  },
  amber: {
    label: 'Amber',
    strokeHex: '#D97706',
    fillRgba: 'rgba(245, 158, 11, 0.09)',
    darkFillRgba: 'rgba(245, 158, 11, 0.14)',
    threeHex: 0xf59e0b,
    pillClass: 'border-amber-500/60 bg-amber-500/15 text-amber-700 dark:text-amber-300',
    swatchClass: 'bg-amber-500',
  },
  rose: {
    label: 'Rose',
    strokeHex: '#E11D48',
    fillRgba: 'rgba(244, 63, 94, 0.08)',
    darkFillRgba: 'rgba(244, 63, 94, 0.14)',
    threeHex: 0xf43f5e,
    pillClass: 'border-rose-500/60 bg-rose-500/15 text-rose-700 dark:text-rose-300',
    swatchClass: 'bg-rose-500',
  },
  slate: {
    label: 'Slate',
    strokeHex: '#475569',
    fillRgba: 'rgba(100, 116, 139, 0.08)',
    darkFillRgba: 'rgba(148, 163, 184, 0.12)',
    threeHex: 0x64748b,
    pillClass: 'border-slate-500/60 bg-slate-500/15 text-slate-700 dark:text-slate-300',
    swatchClass: 'bg-slate-500',
  },
}

export type ModuleCategory = 'core' | 'aws' | 'devops' | 'automation'

export interface ModuleDefinition {
  type: ModuleType
  label: string
  role: string
  simpleAnalogy: string
  purpose: string
  howItWorks: string
  whenToUse: string[]
  connectsWith: string[]
  scalingTip: string
  examples: string
  column: number
  category: ModuleCategory
  accentClass: string
  badgeClass: string
}

export const MODULE_DEFINITIONS: ModuleDefinition[] = [
  // Core System Design
  {
    type: 'client',
    label: 'User App (Client)',
    role: 'Web browser or mobile app users open',
    simpleAnalogy: 'Like the storefront window and ordering screen a customer touches first.',
    purpose:
      'The screen where real users sign in, tap buttons, view pages, and send requests to your backend.',
    howItWorks:
      'Runs on the user’s phone or browser, shows the UI, saves login tokens locally, and talks to your servers over HTTPS or WebSockets.',
    whenToUse: [
      'Every app starts with a Web app, iOS/Android app, or desktop client',
      'Sends API requests, uploads photos/videos, and renders live updates',
    ],
    connectsWith: ['Domain Lookup (DNS)', 'Fast Content Network (CDN)', 'API Gateway'],
    scalingTip:
      'Cache static assets on a CDN and avoid making dozens of small API calls on page load.',
    examples: 'React Web App, Next.js, iOS / Android, Flutter',
    column: 0,
    category: 'core',
    accentClass: 'border-l-sky-500',
    badgeClass: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
  },
  {
    type: 'dns',
    label: 'Domain Lookup (DNS)',
    role: 'Turns website names into server IP addresses',
    simpleAnalogy: 'Like your phone’s contacts list that looks up a friend’s number from their name.',
    purpose:
      'Translates human-friendly names like myapp.com into the exact server IP address, picking the closest healthy region.',
    howItWorks:
      'When someone opens your site, DNS replies in milliseconds with the nearest server IP and automatically switches to a backup region if one goes down.',
    whenToUse: [
      'Routing global users to the fastest nearby data center',
      'Automatic failover if your primary cloud region has an outage',
    ],
    connectsWith: ['User App (Client)', 'Security Shield (WAF)', 'Load Balancer'],
    scalingTip:
      'Use GeoDNS routing and short health-check intervals so traffic shifts away from dead regions automatically.',
    examples: 'AWS Route 53, Cloudflare DNS, Google Cloud DNS',
    column: 0,
    category: 'core',
    accentClass: 'border-l-cyan-600',
    badgeClass: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
  },
  {
    type: 'firewall',
    label: 'Security Shield (WAF)',
    role: 'Blocks hackers, bots & fake traffic spikes',
    simpleAnalogy: 'Like a security guard checking bags at the door before anyone enters the building.',
    purpose:
      'Inspects incoming web traffic at the edge to stop SQL injection, spam bots, and DDoS floods before they hit your servers.',
    howItWorks:
      'Filters every HTTP request using security rules and rate limits—bad traffic is dropped immediately while real users pass straight through.',
    whenToUse: [
      'Protecting login, signup, and checkout pages from bots and attackers',
      'Stopping sudden fake traffic floods (DDoS) from crashing your app',
    ],
    connectsWith: ['Domain Lookup (DNS)', 'Fast Content Network (CDN)', 'Load Balancer'],
    scalingTip:
      'Put your Security Shield in front of the Load Balancer or CDN so attacks never reach your paid compute servers.',
    examples: 'Cloudflare WAF, AWS WAF + Shield, Imperva',
    column: 1,
    category: 'core',
    accentClass: 'border-l-red-500',
    badgeClass: 'bg-red-500/10 text-red-700 dark:text-red-300',
  },
  {
    type: 'reverse_proxy',
    label: 'Traffic Gatekeeper (Proxy)',
    role: 'Handles HTTPS locks & forwards safe requests',
    simpleAnalogy: 'Like a building receptionist who checks your ID and points you to the right office.',
    purpose:
      'Sits in front of internal servers to handle HTTPS/SSL encryption, compress responses, and forward requests to the right backend port.',
    howItWorks:
      'Terminates encrypted HTTPS traffic once at the front door so your internal servers don’t waste CPU repeating encryption work.',
    whenToUse: [
      'Hosting multiple backend apps or static sites behind one domain name',
      'Managing SSL certificates, gzip compression, and security headers in one place',
    ],
    connectsWith: ['User App (Client)', 'Server', 'File & Media Storage'],
    scalingTip:
      'Keep your Reverse Proxy stateless and enable HTTP/2 + compression to speed up mobile loads.',
    examples: 'Nginx, Caddy, Traefik, Envoy',
    column: 1,
    category: 'core',
    accentClass: 'border-l-emerald-500',
    badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
  {
    type: 'cdn',
    label: 'Fast Content Network (CDN)',
    role: 'Delivers images & videos from nearby edge servers',
    simpleAnalogy: 'Like keeping local copies of popular books in neighborhood libraries instead of flying them from one warehouse.',
    purpose:
      'Stores copies of images, videos, CSS, and web pages across hundreds of cities worldwide so users download them from a server nearby.',
    howItWorks:
      'When a user requests a photo or JS bundle, the nearest edge node serves the cached copy instantly instead of bothering your main server.',
    whenToUse: [
      'Serving images, videos, React bundles, and public pages quickly worldwide',
      'Cutting origin server bandwidth bills and protecting against traffic spikes',
    ],
    connectsWith: ['User App (Client)', 'File & Media Storage', 'Load Balancer'],
    scalingTip:
      'Set long cache headers with versioned file names (like app.v2.js) so updates appear cleanly without stale caches.',
    examples: 'Cloudflare, Fastly, AWS CloudFront, Vercel Edge',
    column: 1,
    category: 'core',
    accentClass: 'border-l-cyan-500',
    badgeClass: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
  },
  {
    type: 'load_balancer',
    label: 'Load Balancer',
    role: 'Splits traffic evenly across multiple servers',
    simpleAnalogy: 'Like a restaurant host seating new guests at whichever table or waiter is currently free.',
    purpose:
      'Spreads incoming user requests across a pool of servers and skips any server that crashes or slows down.',
    howItWorks:
      'Pings every Server every few seconds; healthy servers share the traffic evenly while unhealthy ones are automatically bypassed.',
    whenToUse: [
      'When one Server isn’t enough and you want to run 2, 5, or 50 servers together',
      'Zero-downtime deployments where old servers drain while new ones take over',
    ],
    connectsWith: ['Security Shield (WAF)', 'API Gateway', 'Server'],
    scalingTip:
      'Never store user login sessions inside a single Server’s RAM—store them in Fast Memory Cache (Redis) so any server can serve any user.',
    examples: 'AWS ALB / NLB, Nginx, HAProxy, Envoy',
    column: 1,
    category: 'core',
    accentClass: 'border-l-teal-500',
    badgeClass: 'bg-teal-500/10 text-teal-700 dark:text-teal-300',
  },
  {
    type: 'api_gateway',
    label: 'API Gateway',
    role: 'Front door that routes calls & limits abuse',
    simpleAnalogy: 'Like an airport check-in counter that verifies your ticket and sends you to the right gate.',
    purpose:
      'Single public entry point that checks login tokens, stops users from spamming requests (rate limiting), and routes URLs like /orders or /users to the right server.',
    howItWorks:
      'Receives every API call, verifies JWTs/API keys, enforces per-user quotas, and forwards clean requests to internal Servers.',
    whenToUse: [
      'You have multiple backend Servers (Auth, Orders, Search) behind one domain',
      'Enforcing rate limits, CORS, API keys, and request logging centrally',
    ],
    connectsWith: ['User App (Client)', 'Login & Auth', 'Server'],
    scalingTip:
      'Enable strict rate limits per IP or user ID at the API Gateway so one noisy user cannot slow down everyone else.',
    examples: 'Kong, AWS API Gateway, KrakenD, Traefik',
    column: 1,
    category: 'core',
    accentClass: 'border-l-indigo-500',
    badgeClass: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
  },
  {
    type: 'auth',
    label: 'Login & Auth',
    role: 'Sign-in, passwords, tokens & permissions',
    simpleAnalogy: 'Like a hotel keycard desk that checks your ID once and hands you a card that opens your room.',
    purpose:
      'Verifies who the user is (email/password, Google/Apple login, 2FA) and issues secure access tokens for the rest of your app.',
    howItWorks:
      'Hashes passwords safely, validates OAuth logins, and returns signed JWT tokens or sessions that Servers check in microseconds.',
    whenToUse: [
      'User sign-up, login, Google/GitHub SSO, and password resets',
      'Controlling Admin vs. Customer permissions across all endpoints',
    ],
    connectsWith: ['API Gateway', 'Server', 'Main Database'],
    scalingTip:
      'Keep auth checks fast using signed stateless JWTs or caching active sessions in Redis instead of querying SQL on every click.',
    examples: 'Auth0, Clerk, Supabase Auth, Keycloak, AWS Cognito',
    column: 2,
    category: 'core',
    accentClass: 'border-l-amber-500',
    badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  },
  {
    type: 'service',
    label: 'Server',
    role: 'Runs core app logic (orders, chat, bookings)',
    simpleAnalogy: 'Like a restaurant kitchen where chefs read incoming orders, fetch ingredients, and prepare the final meal.',
    purpose:
      'The brain of your backend: checks rules, reads/writes databases, charges payments, and builds the answers sent back to the user.',
    howItWorks:
      'Listens for API requests (GET/POST), runs your business code (e.g., check stock, save booking), and talks to caches, queues, and databases.',
    whenToUse: [
      'Running your core backend APIs (Node.js, Python, Go, Java)',
      'Separating big domains like Payments, Users, or Feeds into dedicated Servers',
    ],
    connectsWith: ['Load Balancer', 'Fast Memory Cache', 'Main Database', 'Task Queue'],
    scalingTip:
      'Keep your Server stateless so you can instantly launch extra Server copies behind a Load Balancer whenever traffic spikes.',
    examples: 'Node.js / Express, FastAPI, Go, Spring Boot',
    column: 2,
    category: 'core',
    accentClass: 'border-l-violet-500',
    badgeClass: 'bg-violet-500/10 text-violet-700 dark:text-violet-300',
  },
  {
    type: 'graphql_api',
    label: 'Smart Data API (GraphQL)',
    role: 'Lets apps ask for exact fields in one call',
    simpleAnalogy: 'Like a custom buffet plate where you take only the exact items you want instead of ordering 5 separate dishes.',
    purpose:
      'Combines data from multiple backend Servers into one flexible endpoint so web and mobile apps fetch everything they need in a single request.',
    howItWorks:
      'Reads a typed query from the app, fetches user profile + recent orders + notifications in parallel, and merges only requested fields.',
    whenToUse: [
      'Mobile apps on slow networks that want one round trip instead of 6 REST calls',
      'Unified Backend-for-Frontend (BFF) stitching several internal Servers',
    ],
    connectsWith: ['User App (Client)', 'Server', 'Fast Memory Cache'],
    scalingTip:
      'Add query depth/complexity limits and DataLoader batching so nested queries cannot overload your database.',
    examples: 'Apollo GraphQL, Hasura, GraphQL Yoga, tRPC',
    column: 2,
    category: 'core',
    accentClass: 'border-l-pink-600',
    badgeClass: 'bg-pink-500/10 text-pink-700 dark:text-pink-300',
  },
  {
    type: 'websocket',
    label: 'Live Chat Server (WebSocket)',
    role: 'Two-way live connection for chat & feeds',
    simpleAnalogy: 'Like an open phone call where both sides can speak immediately without dialing again each time.',
    purpose:
      'Keeps a live, persistent connection open with users so chat messages, stock prices, and typing indicators appear instantaneously.',
    howItWorks:
      'Upgrades an HTTP link into a persistent socket and uses Redis Pub/Sub behind the scenes to broadcast events across server instances.',
    whenToUse: [
      'Real-time chat rooms, live multiplayer games, and collaborative editors',
      'Instant notifications, live sports/stock tickers, and delivery maps',
    ],
    connectsWith: ['User App (Client)', 'Load Balancer', 'Fast Memory Cache'],
    scalingTip:
      'Pair multiple WebSocket servers with Redis Pub/Sub so a message sent to Server A reaches users connected to Server B.',
    examples: 'Socket.IO, Ably, Pusher, Liveblocks, AWS API Gateway WS',
    column: 2,
    category: 'core',
    accentClass: 'border-l-fuchsia-500',
    badgeClass: 'bg-fuchsia-500/10 text-fuchsia-700 dark:text-fuchsia-300',
  },
  {
    type: 'worker',
    label: 'Background Job Worker',
    role: 'Handles slow tasks without blocking users',
    simpleAnalogy: 'Like a photo lab developing film in the back room while the cashier helps the next customer.',
    purpose:
      'Picks up heavy jobs from a Queue (sending emails, resizing videos, creating PDFs) so your main Server stays fast for live users.',
    howItWorks:
      'Polls a Task Queue continuously, runs the heavy job safely with automatic retries on error, and saves results to Database or Storage.',
    whenToUse: [
      'Video encoding, thumbnail resizing, invoice PDFs, and bulk emails',
      'Any task taking longer than ~300ms that the user doesn’t need immediately',
    ],
    connectsWith: ['Task Queue', 'Main Database', 'File & Media Storage'],
    scalingTip:
      'Scale Worker count automatically based on Queue backlog length—spin up more workers during rush hours and scale down at night.',
    examples: 'BullMQ Workers, Celery, Sidekiq, Temporal Workers',
    column: 2,
    category: 'core',
    accentClass: 'border-l-amber-600',
    badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  },
  {
    type: 'cache',
    label: 'Fast Memory Cache',
    role: 'Stores popular data in RAM for instant speed',
    simpleAnalogy: 'Like keeping your most-used ingredients on the kitchen counter instead of walking to the basement freezer every time.',
    purpose:
      'Keeps frequently read data, user sessions, and counters in super-fast computer RAM (under 1ms) so the main database isn’t overwhelmed.',
    howItWorks:
      'Your Server checks the Cache first (Cache Hit = instant reply). If missing (Cache Miss), it fetches from the Database and saves a copy in Cache.',
    whenToUse: [
      'Popular product pages, home feeds, leaderboards, and user sessions',
      'Rate-limit counters and protecting SQL databases from heavy read spikes',
    ],
    connectsWith: ['Server', 'Main Database', 'Table Database (SQL)'],
    scalingTip:
      'Always set an expiration time (TTL) and have a fallback to the Database if Cache restarts—never treat Cache as your only storage.',
    examples: 'Redis, Valkey, Memcached, Upstash',
    column: 3,
    category: 'core',
    accentClass: 'border-l-yellow-500',
    badgeClass: 'bg-yellow-500/10 text-yellow-700 dark:text-yellow-300',
  },
  {
    type: 'queue',
    label: 'Task Queue',
    role: 'Safe waiting line for background jobs',
    simpleAnalogy: 'Like a ticket printer at a busy coffee shop so baristas make drinks in order without dropping orders.',
    purpose:
      'Buffers sudden spikes in work and guarantees slow jobs get processed cleanly by Background Workers with automatic retries.',
    howItWorks:
      'Your Server drops a small job message into the Queue in ~2ms and immediately replies “Success!” to the user while Workers finish the rest.',
    whenToUse: [
      'Absorbing flash-sale traffic bursts without crashing downstream databases',
      'Ensuring emails, webhooks, and order updates retry safely if a server hiccups',
    ],
    connectsWith: ['Server', 'Background Job Worker', 'Alerts (Email / Push / SMS)'],
    scalingTip:
      'Configure a Dead-Letter Queue (DLQ) so poison jobs that fail 5 times get moved aside for inspection instead of blocking healthy jobs.',
    examples: 'RabbitMQ, BullMQ, AWS SQS, Google Pub/Sub',
    column: 3,
    category: 'core',
    accentClass: 'border-l-orange-500',
    badgeClass: 'bg-orange-500/10 text-orange-700 dark:text-orange-300',
  },
  {
    type: 'event_stream',
    label: 'Live Event Stream',
    role: 'High-speed broadcast pipe for app activity',
    simpleAnalogy: 'Like a live radio broadcast where many departments tune in to hear every order placed in real time.',
    purpose:
      'Records a continuous, replayable timeline of events (clicks, orders, sensor ticks) that multiple independent apps can read at once.',
    howItWorks:
      'Producers append events to partitioned logs; Analytics, Search, Billing, and Notifications each read the same stream at their own pace.',
    whenToUse: [
      'Real-time clickstreams, fraud monitoring, and live data syncing across teams',
      'Connecting many microservices without them calling each other directly',
    ],
    connectsWith: ['Server', 'Analytics Warehouse', 'Search Engine', 'AI Assistant (LLM Agent)'],
    scalingTip:
      'Choose your partition key carefully (like user_id or order_id) so events stay ordered while consumers scale in parallel.',
    examples: 'Apache Kafka, Redpanda, AWS Kinesis, Confluent',
    column: 3,
    category: 'core',
    accentClass: 'border-l-orange-600',
    badgeClass: 'bg-orange-500/10 text-orange-700 dark:text-orange-300',
  },
  {
    type: 'payment_gateway',
    label: 'Payment Processor',
    role: 'Safely handles cards, UPI, checkout & refunds',
    simpleAnalogy: 'Like a bank-approved card terminal at a store so the shop never has to guard raw credit card numbers itself.',
    purpose:
      'Collects cards, UPI, and wallets securely under PCI compliance, runs fraud checks, and tells your Server when payment succeeds.',
    howItWorks:
      'The User App sends card details directly to Stripe/Razorpay; they return a safe token and send a signed Webhook when funds settle.',
    whenToUse: [
      'E-commerce checkouts, SaaS subscriptions, marketplace payouts, and refunds',
      'Accepting global cards, Apple Pay, Google Pay, or UPI securely',
    ],
    connectsWith: ['User App (Client)', 'Server', 'Instant Trigger (Webhook)'],
    scalingTip:
      'Always use idempotency keys on charge requests and verify payment status via signed Webhooks—never trust client browser redirects alone.',
    examples: 'Stripe, Razorpay, PayPal, Adyen',
    column: 3,
    category: 'core',
    accentClass: 'border-l-emerald-600',
    badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
  {
    type: 'search',
    label: 'Search Engine',
    role: 'Powers fast search bars, filters & typo fixes',
    simpleAnalogy: 'Like the index at the back of a giant encyclopedia that lets you find any topic in half a second.',
    purpose:
      'Indexes products, articles, and locations so users get instant search suggestions, typo tolerance, and sidebar filters.',
    howItWorks:
      'Data changes in your Main Database are synced into inverted text indexes so complex searches finish in <20ms instead of slow SQL scans.',
    whenToUse: [
      'E-commerce search bars with price/brand filters and typo correction',
      'Searching logs, help docs, profiles, or nearby restaurants on a map',
    ],
    connectsWith: ['Server', 'Main Database', 'Task Queue'],
    scalingTip:
      'Keep your primary Database as the source of truth and sync changes to the Search Engine asynchronously via a Queue or CDC stream.',
    examples: 'Elasticsearch, Typesense, Meilisearch, Algolia',
    column: 3,
    category: 'core',
    accentClass: 'border-l-pink-500',
    badgeClass: 'bg-pink-500/10 text-pink-700 dark:text-pink-300',
  },
  {
    type: 'notifications',
    label: 'Alerts (Email / Push / SMS)',
    role: 'Sends OTPs, push alerts, emails & texts',
    simpleAnalogy: 'Like a courier desk that decides whether to send a letter by email, SMS text, or phone alert.',
    purpose:
      'Delivers verification OTP codes, receipts, shipping alerts, and mobile push notifications through specialized providers.',
    howItWorks:
      'Reads jobs from a Task Queue, checks user Do-Not-Disturb preferences, renders HTML/text templates, and dispatches via FCM, APNs, Twilio, or Resend.',
    whenToUse: [
      'Login OTP codes, order receipts, password resets, and chat push alerts',
      'Keeping slow email/SMS API calls out of your main Server request cycle',
    ],
    connectsWith: ['Task Queue', 'Background Job Worker', 'User App (Client)'],
    scalingTip:
      'Put urgent OTP codes in a separate high-priority queue from bulk marketing newsletters so promos never delay login codes.',
    examples: 'Firebase FCM, Apple APNs, Twilio, SendGrid, Resend',
    column: 3,
    category: 'core',
    accentClass: 'border-l-rose-500',
    badgeClass: 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
  },
  {
    type: 'database',
    label: 'Main Database',
    role: 'Saves permanent app data like users & orders',
    simpleAnalogy: 'Like the master filing cabinet where every customer account and receipt is safely stored forever.',
    purpose:
      'Your permanent source of truth that stores structured app data reliably on disk even if servers restart or crash.',
    howItWorks:
      'Writes changes safely to disk using transactions and replicates copies to backup/read nodes so data isn’t lost if one machine dies.',
    whenToUse: [
      'General-purpose persistent storage for users, posts, settings, and orders',
      'Starting out cleanly before specializing into SQL, NoSQL, or Analytics DBs',
    ],
    connectsWith: ['Server', 'Fast Memory Cache', 'Search Engine'],
    scalingTip:
      'Use connection pooling, add indexes on commonly searched columns, and offload heavy reads to a Fast Memory Cache or Read Replica.',
    examples: 'PostgreSQL, MySQL, MongoDB, CockroachDB',
    column: 4,
    category: 'core',
    accentClass: 'border-l-emerald-500',
    badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
  {
    type: 'postgres_sql',
    label: 'Table Database (SQL)',
    role: 'Strict tables & rules great for money & bookings',
    simpleAnalogy: 'Like a strict spreadsheet ledger where every row must follow exact column rules and math balances cleanly.',
    purpose:
      'Relational database with strict schemas, joins, and ACID guarantees—two people can never accidentally book the same seat or spend the same dollar twice.',
    howItWorks:
      'Stores linked tables (Users, Orders, Payments) with foreign keys and locks critical rows briefly during money or inventory updates.',
    whenToUse: [
      'Banking ledgers, seat/hotel bookings, e-commerce carts, and user accounts',
      'Whenever accuracy and strong relationships between tables matter most',
    ],
    connectsWith: ['Server', 'Fast Memory Cache', 'Analytics Warehouse'],
    scalingTip:
      'Scale reads first with Read Replicas and Redis caching; add pgvector if you also need lightweight AI search alongside SQL.',
    examples: 'PostgreSQL, MySQL, Supabase, Neon, CockroachDB',
    column: 4,
    category: 'core',
    accentClass: 'border-l-sky-600',
    badgeClass: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
  },
  {
    type: 'mongodb_nosql',
    label: 'Document Database (NoSQL)',
    role: 'Flexible JSON storage easy to change fast',
    simpleAnalogy: 'Like digital manila folders where each folder holds whatever notes, lists, or attributes that item needs.',
    purpose:
      'Stores rich JSON documents without rigid table columns, making it easy to evolve product attributes or scale across many shards.',
    howItWorks:
      'Saves entire nested objects (like a product + variants + reviews) together in one document so reads don’t need multi-table joins.',
    whenToUse: [
      'Product catalogs with varying specs (shoes vs. laptops), CMS pages, and user profiles',
      'Fast-moving apps handling millions of flexible records across shards',
    ],
    connectsWith: ['Server', 'Fast Memory Cache', 'Search Engine'],
    scalingTip:
      'Embed data that is always read together, but split unbounded arrays (like millions of comments) into their own collection.',
    examples: 'MongoDB Atlas, Google Firestore, Couchbase, AWS DocumentDB',
    column: 4,
    category: 'core',
    accentClass: 'border-l-green-600',
    badgeClass: 'bg-green-500/10 text-green-700 dark:text-green-300',
  },
  {
    type: 'timeseries_db',
    label: 'Time & Metrics DB',
    role: 'Stores fast time-stamped logs & IoT data',
    simpleAnalogy: 'Like an automatic fitness tracker recording your heart rate every second and shrinking old months cleanly.',
    purpose:
      'Built specifically for millions of timestamped readings (IoT sensors, CPU metrics, stock ticks) with fast chart rollups and auto-compression.',
    howItWorks:
      'Groups incoming writes into time chunks (hours/days), compresses older data heavily, and pre-computes hourly/daily averages.',
    whenToUse: [
      'IoT smart-home/fleet sensors, server monitoring metrics, and financial charts',
      'Append-heavy telemetry where querying “last 24 hours by 5-min bucket” must be instant',
    ],
    connectsWith: ['Live Event Stream', 'Server', 'Health & Logs Monitor'],
    scalingTip:
      'Set retention policies to automatically downsample old 1-second data into 1-hour summaries after 30 days to save storage.',
    examples: 'TimescaleDB, InfluxDB, QuestDB, Prometheus',
    column: 4,
    category: 'core',
    accentClass: 'border-l-teal-600',
    badgeClass: 'bg-teal-500/10 text-teal-700 dark:text-teal-300',
  },
  {
    type: 'graph_db',
    label: 'Relationship DB (Graph)',
    role: 'Maps social friends, followers & fraud rings',
    simpleAnalogy: 'Like a detective’s string-and-pin board showing who knows whom and which accounts share the same device.',
    purpose:
      'Stores people/things as dots and relationships as direct links so exploring “friends-of-friends” takes milliseconds.',
    howItWorks:
      'Follows direct pointer links in memory instead of scanning huge SQL join tables, keeping deep 3–5 hop queries super fast.',
    whenToUse: [
      'Social networks (“People you may know”), fraud detection rings, and supply chains',
      'Knowledge graphs and complex permission trees (Org -> Folder -> Doc)',
    ],
    connectsWith: ['Server', 'AI Assistant (LLM Agent)', 'Main Database'],
    scalingTip:
      'Use a Graph DB only for heavy multi-hop relationship queries; keep user profiles and binary files in your main DB or Object Storage.',
    examples: 'Neo4j, Amazon Neptune, Memgraph, Dgraph',
    column: 4,
    category: 'core',
    accentClass: 'border-l-indigo-500',
    badgeClass: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
  },
  {
    type: 'vector_db',
    label: 'AI Memory DB (Vector)',
    role: 'Stores AI meanings for smart search & chat',
    simpleAnalogy: 'Like organizing a library by idea similarity instead of alphabetical title so related concepts sit side by side.',
    purpose:
      'Stores numerical AI embeddings of text and images so AI Assistants can look up exact relevant facts from your docs (RAG) before answering.',
    howItWorks:
      'Converts documents into number lists (vectors), builds fast HNSW indexes, and finds the top 5 closest matches to a user’s question.',
    whenToUse: [
      'AI chatbots answering questions from your PDFs, help center, or codebase (RAG)',
      '“Find visually similar shoes” or semantic recommendation feeds',
    ],
    connectsWith: ['AI Assistant (LLM Agent)', 'Data Pipeline (Airflow ETL)', 'File & Media Storage'],
    scalingTip:
      'Combine vector similarity search with metadata filters (like tenant_id or date) so users only search documents they own.',
    examples: 'Pinecone, Qdrant, Weaviate, pgvector, Chroma',
    column: 4,
    category: 'core',
    accentClass: 'border-l-purple-500',
    badgeClass: 'bg-purple-500/10 text-purple-700 dark:text-purple-300',
  },
  {
    type: 'data_warehouse',
    label: 'Analytics Warehouse',
    role: 'Crunches huge history data for charts & BI',
    simpleAnalogy: 'Like a giant accounting vault where millions of past receipts are totaled up for monthly business reports.',
    purpose:
      'Column-based analytics database built to scan billions of historical rows for dashboards, revenue funnels, and ML training.',
    howItWorks:
      'Data pipelines copy nightly or streaming snapshots out of production databases into the Warehouse so heavy BI charts never slow live users.',
    whenToUse: [
      'Executive revenue dashboards, user retention funnels, and ad attribution',
      'Storing years of historical events safely separate from your live app DB',
    ],
    connectsWith: ['Data Pipeline (Airflow ETL)', 'Live Event Stream', 'Table Database (SQL)'],
    scalingTip:
      'Never connect live user checkout traffic to your Analytics Warehouse—keep OLTP (live app) and OLAP (analytics) strictly separate.',
    examples: 'Snowflake, Google BigQuery, ClickHouse, AWS Redshift',
    column: 4,
    category: 'core',
    accentClass: 'border-l-blue-500',
    badgeClass: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
  },
  {
    type: 'object_storage',
    label: 'File & Media Storage',
    role: 'Saves user photos, videos, PDFs & backups',
    simpleAnalogy: 'Like an unlimited cloud hard drive built specifically for files rather than database text rows.',
    purpose:
      'Cheap, ultra-durable storage for unstructured files—profile avatars, 4K videos, PDFs, exports, and database backups.',
    howItWorks:
      'Your Server hands the User App a temporary upload link (presigned URL) so huge files go straight to storage without clogging your Server.',
    whenToUse: [
      'User image/video uploads, downloadable reports, and AI training PDFs',
      'Automated daily database backups and static website hosting',
    ],
    connectsWith: ['User App (Client)', 'Fast Content Network (CDN)', 'Background Job Worker'],
    scalingTip:
      'Always serve public images/videos from File Storage through a CDN and use direct presigned uploads for large files.',
    examples: 'Cloudflare R2, MinIO, Google Cloud Storage, AWS S3',
    column: 4,
    category: 'core',
    accentClass: 'border-l-lime-600',
    badgeClass: 'bg-lime-500/10 text-lime-700 dark:text-lime-300',
  },
  {
    type: 'monitoring',
    label: 'Health & Logs Monitor',
    role: 'Tracks app speed, errors & sends crash alerts',
    simpleAnalogy: 'Like a hospital heart-rate monitor and car dashboard warning lights watching every server 24/7.',
    purpose:
      'Collects error logs, CPU/RAM usage, response times, and alerts engineers in Slack/PagerDuty before users even notice a problem.',
    howItWorks:
      'Every Server and Database streams logs and trace IDs into dashboards where you can pinpoint exact slow queries or failing endpoints.',
    whenToUse: [
      'Debugging production crashes, memory leaks, and slow database queries',
      'Getting instant Slack/SMS alerts when error rates cross 1%',
    ],
    connectsWith: ['Server', 'Main Database', 'Security Activity Log (Audit)'],
    scalingTip:
      'Add a unique Request ID to every incoming request so you can trace one user’s journey across every server log.',
    examples: 'Grafana, Prometheus, Datadog, Sentry, OpenTelemetry',
    column: 5,
    category: 'core',
    accentClass: 'border-l-slate-500',
    badgeClass: 'bg-slate-500/10 text-slate-700 dark:text-slate-300',
  },

  // AWS Cloud Components
  {
    type: 'aws_cloudfront',
    label: 'AWS Global CDN (CloudFront)',
    role: 'Speeds up websites & media worldwide on AWS',
    simpleAnalogy: 'Like Amazon Prime local fulfillment hubs placing your files right next to every city.',
    purpose:
      'Amazon’s global edge CDN that caches S3 images, websites, and API responses close to users while blocking bad traffic via AWS WAF.',
    howItWorks:
      'Intercepts user requests at the nearest AWS Edge location, handles HTTPS encryption, and only calls S3 or your Load Balancer on cache misses.',
    whenToUse: [
      'Hosting fast React apps + user media stored in AWS S3 buckets',
      'Cutting AWS data-transfer costs and speeding up global page loads',
    ],
    connectsWith: ['User App (Client)', 'AWS File Bucket (S3)', 'Load Balancer'],
    scalingTip:
      'Always lock down your S3 bucket with Origin Access Control (OAC) so users can only reach files through CloudFront.',
    examples: 'Amazon CloudFront + AWS WAF + ACM SSL',
    column: 1,
    category: 'aws',
    accentClass: 'border-l-purple-500',
    badgeClass: 'bg-purple-500/10 text-purple-700 dark:text-purple-300',
  },
  {
    type: 'aws_vpc',
    label: 'Private Network (AWS VPC)',
    role: 'Keeps servers & databases hidden safely from public',
    simpleAnalogy: 'Like a fenced private office park with only one guarded front gate and locked back rooms for valuables.',
    purpose:
      'Your own isolated virtual network inside AWS separating public load balancers from private backend servers and locked-down databases.',
    howItWorks:
      'Splits your cloud into Public Subnets (Load Balancers) and Private Subnets (Servers & Databases) governed by Security Group firewall rules.',
    whenToUse: [
      'Ensuring hackers on the public internet can never directly ping your RDS Database',
      'Organizing production staging and enterprise compliance networks',
    ],
    connectsWith: ['Load Balancer', 'Cloud Server (AWS EC2)', 'AWS SQL Database (RDS)'],
    scalingTip:
      'Put Databases in isolated private subnets with zero public IP addresses—only your backend Servers should be allowed to connect.',
    examples: 'AWS VPC, Public/Private Subnets, NAT Gateway, Security Groups',
    column: 1,
    category: 'aws',
    accentClass: 'border-l-emerald-600',
    badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
  {
    type: 'aws_lambda',
    label: 'Serverless Function (Lambda)',
    role: 'Runs small code automatically on demand',
    simpleAnalogy: 'Like calling an Uber only when you need a ride instead of paying for a parked car 24/7.',
    purpose:
      'Runs single functions in the cloud without managing any servers—scales from zero to thousands instantly and bills only per millisecond.',
    howItWorks:
      'Wakes up when triggered by API Gateway, a Queue message, or a new S3 file upload, runs your function, and shuts back down automatically.',
    whenToUse: [
      'Webhooks, image thumbnails on upload, scheduled jobs, and bursty APIs',
      'Side projects or startups wanting zero server maintenance and low idle cost',
    ],
    connectsWith: ['API Gateway', 'AWS Message Queue (SQS/SNS)', 'AWS Fast NoSQL (DynamoDB)'],
    scalingTip:
      'Keep Lambda bundles small for faster cold starts, and use RDS Proxy if calling SQL databases under heavy burst traffic.',
    examples: 'AWS Lambda, Cloudflare Workers, Vercel Functions',
    column: 2,
    category: 'aws',
    accentClass: 'border-l-orange-500',
    badgeClass: 'bg-orange-500/10 text-orange-700 dark:text-orange-300',
  },
  {
    type: 'aws_ec2',
    label: 'Cloud Server (AWS EC2)',
    role: 'Virtual computer running your backend 24/7',
    simpleAnalogy: 'Like renting a dedicated computer inside Amazon’s data center that stays on non-stop.',
    purpose:
      'Full virtual servers on AWS for steady 24/7 APIs, WebSockets, machine learning models, or custom software needing OS control.',
    howItWorks:
      'Runs inside an Auto Scaling Group behind a Load Balancer so AWS automatically launches extra EC2 computers when CPU gets busy.',
    whenToUse: [
      'Always-on backends with predictable traffic (cheaper than serverless at high scale)',
      'Long-running WebSockets, GPU AI inference, or custom Linux binaries',
    ],
    connectsWith: ['Load Balancer', 'Private Network (AWS VPC)', 'AWS SQL Database (RDS)'],
    scalingTip:
      'Spread your EC2 Auto Scaling Group across at least 2 Availability Zones so a single data center issue won’t take you offline.',
    examples: 'AWS EC2, Auto Scaling Groups, Spot Instances',
    column: 2,
    category: 'aws',
    accentClass: 'border-l-amber-600',
    badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  },
  {
    type: 'aws_sqs_sns',
    label: 'AWS Message Queue (SQS/SNS)',
    role: 'Cloud mailbox & broadcast alert system',
    simpleAnalogy: 'Like an office mailroom (SNS) copying memos into each department’s secure inbox (SQS).',
    purpose:
      'Managed AWS messaging: SNS broadcasts one event to many subscribers, while SQS holds each job safely until a Lambda or Server finishes it.',
    howItWorks:
      'Order Server publishes “OrderPaid” to SNS -> SNS delivers copies into Billing SQS, Email SQS, and Analytics SQS reliably.',
    whenToUse: [
      'Reliable background jobs and event fan-out inside AWS without running Kafka',
      'Decoupling payment webhooks from slow email/invoice workers',
    ],
    connectsWith: ['Server', 'Serverless Function (Lambda)', 'Background Job Worker'],
    scalingTip:
      'Always attach an SQS Dead-Letter Queue (DLQ) with maxReceiveCount=3 so failed messages can be replayed after fixing bugs.',
    examples: 'AWS SQS Standard/FIFO, Amazon SNS, EventBridge',
    column: 3,
    category: 'aws',
    accentClass: 'border-l-fuchsia-500',
    badgeClass: 'bg-fuchsia-500/10 text-fuchsia-700 dark:text-fuchsia-300',
  },
  {
    type: 'aws_rds',
    label: 'AWS SQL Database (RDS)',
    role: 'Managed SQL database with auto backups',
    simpleAnalogy: 'Like hiring a professional pit crew to back up, patch, and keep your SQL database running smoothly.',
    purpose:
      'Managed PostgreSQL, MySQL, or Aurora on AWS featuring automated daily snapshots, easy read replicas, and Multi-AZ automatic failover.',
    howItWorks:
      'Handles OS patching and keeps a warm standby copy in another building (AZ); if the main database fails, it switches over in ~60 seconds.',
    whenToUse: [
      'Production user, payment, booking, and inventory tables on AWS',
      'Teams wanting reliable PostgreSQL/MySQL without manual DBA chores',
    ],
    connectsWith: ['Server', 'Cloud Server (AWS EC2)', 'Fast Memory Cache'],
    scalingTip:
      'Enable Multi-AZ for production reliability and put RDS Proxy in front if Serverless Functions (Lambda) connect to it.',
    examples: 'Amazon RDS PostgreSQL, Amazon Aurora, RDS Proxy',
    column: 4,
    category: 'aws',
    accentClass: 'border-l-blue-600',
    badgeClass: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
  },
  {
    type: 'aws_dynamodb',
    label: 'AWS Fast NoSQL (DynamoDB)',
    role: 'Serverless key-value DB built for huge traffic',
    simpleAnalogy: 'Like a massive wall of numbered lockers where opening locker #8421 takes 5ms whether there are 100 or 100 million lockers.',
    purpose:
      'Fully serverless AWS NoSQL database delivering consistent single-digit millisecond speed at virtually unlimited scale.',
    howItWorks:
      'Automatically spreads keys across solid-state partitions by Partition Key, scaling capacity up and down transparently.',
    whenToUse: [
      'Shopping carts, user sessions, high-speed leaderboards, and IoT/event logs',
      'Serverless AWS Lambda apps that need zero connection-pool headaches',
    ],
    connectsWith: ['Serverless Function (Lambda)', 'Server', 'Live Event Stream'],
    scalingTip:
      'Design your Partition Keys up front around your exact access patterns so hot keys never throttle one partition.',
    examples: 'Amazon DynamoDB, DynamoDB Streams, DAX Cache',
    column: 4,
    category: 'aws',
    accentClass: 'border-l-indigo-600',
    badgeClass: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
  },
  {
    type: 'aws_s3',
    label: 'AWS File Bucket (S3)',
    role: 'Unlimited cloud storage for files & backups',
    simpleAnalogy: 'Like an infinitely expandable storage warehouse that virtually never loses a single file.',
    purpose:
      'Amazon’s ultra-durable cloud object storage (99.999999999% durability) for media uploads, websites, backups, and data lakes.',
    howItWorks:
      'Stores files inside named Buckets and can automatically fire a Lambda or SQS event the instant a new photo or CSV lands.',
    whenToUse: [
      'User photos, videos, PDFs, static frontends, and database backups on AWS',
      'Triggering automated pipelines whenever users upload new files',
    ],
    connectsWith: ['AWS Global CDN (CloudFront)', 'Serverless Function (Lambda)', 'User App (Client)'],
    scalingTip:
      'Enable Lifecycle rules to automatically move old unused files to S3 Glacier after 90 days to slash monthly cloud bills.',
    examples: 'Amazon S3 Standard, S3 Intelligent-Tiering, S3 Glacier',
    column: 4,
    category: 'aws',
    accentClass: 'border-l-red-500',
    badgeClass: 'bg-red-500/10 text-red-700 dark:text-red-300',
  },

  // Containers & DevOps
  {
    type: 'docker',
    label: 'App Box (Docker Container)',
    role: 'Packs app + tools so it runs the same anywhere',
    simpleAnalogy: 'Like a sealed shipping container that carries everything inside cleanly from laptop to any cloud server.',
    purpose:
      'Packages your code, libraries, and runtime into one portable container image so “it works on my laptop” works identically in production.',
    howItWorks:
      'Builds lightweight layered images from a Dockerfile and runs them isolated inside ECS, Kubernetes, or Cloud Run.',
    whenToUse: [
      'Ending environment mismatch bugs between developer laptops and production',
      'Running Node, Python, Go, and workers side-by-side cleanly',
    ],
    connectsWith: ['Container Manager (Kubernetes)', 'Auto Build & Deploy (CI/CD)', 'Load Balancer'],
    scalingTip:
      'Use multi-stage Dockerfiles and slim base images (like Alpine/Distroless) so containers start in seconds and stay secure.',
    examples: 'Docker, Amazon ECS, Google Cloud Run, Fly.io',
    column: 2,
    category: 'devops',
    accentClass: 'border-l-sky-600',
    badgeClass: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
  },
  {
    type: 'kubernetes',
    label: 'Container Manager (Kubernetes)',
    role: 'Auto-starts, scales & heals app containers',
    simpleAnalogy: 'Like a ship’s harbor master automatically loading, replacing, and balancing hundreds of shipping containers across docks.',
    purpose:
      'Orchestrates many Docker containers across a fleet of machines—automatically restarting crashed apps and rolling out zero-downtime updates.',
    howItWorks:
      'Watches your desired state (“keep 4 Servers running”), checks health probes, and auto-scales pods up/down based on CPU or traffic.',
    whenToUse: [
      'Teams running multiple microservices needing auto-healing and rolling updates',
      'Portably running workloads across AWS EKS, Google GKE, or private servers',
    ],
    connectsWith: ['App Box (Docker Container)', 'Load Balancer', 'Internal Traffic Guard (Mesh)'],
    scalingTip:
      'If your team is small (1–3 apps), consider simpler ECS/Cloud Run first; adopt Kubernetes when multi-service scaling warrants it.',
    examples: 'Kubernetes (K8s), Amazon EKS, Google GKE, Helm',
    column: 2,
    category: 'devops',
    accentClass: 'border-l-blue-600',
    badgeClass: 'bg-blue-500/10 text-blue-700 dark:text-blue-300',
  },
  {
    type: 'cicd',
    label: 'Auto Build & Deploy (CI/CD)',
    role: 'Tests code & launches updates automatically',
    simpleAnalogy: 'Like an automated factory assembly line that inspects every part and ships only error-free products.',
    purpose:
      'Automatically runs tests, security checks, and builds whenever you push code to Git, then deploys safely to staging or production.',
    howItWorks:
      'GitHub push -> runs unit tests & linters -> builds Docker container -> deploys progressively to Kubernetes, EC2, or Lambda.',
    whenToUse: [
      'Catching bugs on Pull Requests before they ever reach users',
      'Shipping updates confidently dozens of times a day without manual SSH',
    ],
    connectsWith: ['App Box (Docker Container)', 'Container Manager (Kubernetes)', 'Live Feature Switch (Flags)'],
    scalingTip:
      'Cache dependencies in CI and run fast lint/unit tests first so broken commits fail in under 60 seconds.',
    examples: 'GitHub Actions, GitLab CI, CircleCI, AWS CodePipeline',
    column: 5,
    category: 'devops',
    accentClass: 'border-l-teal-600',
    badgeClass: 'bg-teal-500/10 text-teal-700 dark:text-teal-300',
  },
  {
    type: 'terraform',
    label: 'Cloud Setup Code (Terraform)',
    role: 'Builds servers & DBs from a saved blueprint',
    simpleAnalogy: 'Like an architect’s master blueprint so builders construct the exact same house cleanly in every neighborhood.',
    purpose:
      'Infrastructure-as-Code tool that creates VPCs, databases, buckets, and load balancers from versioned config files instead of manual clicks.',
    howItWorks:
      'Reads your `.tf` blueprint, previews exact changes (`terraform plan`), and safely creates or updates cloud resources across dev/prod.',
    whenToUse: [
      'Spinning up identical staging and production environments with one command',
      'Tracking every cloud firewall or database change inside Git pull requests',
    ],
    connectsWith: ['Private Network (AWS VPC)', 'AWS SQL Database (RDS)', 'Auto Build & Deploy (CI/CD)'],
    scalingTip:
      'Store Terraform state remotely (e.g., S3 + locking) so teammates never accidentally overwrite each other’s cloud changes.',
    examples: 'Terraform, OpenTofu, Pulumi, AWS CDK',
    column: 5,
    category: 'devops',
    accentClass: 'border-l-violet-600',
    badgeClass: 'bg-violet-500/10 text-violet-700 dark:text-violet-300',
  },
  {
    type: 'secrets_vault',
    label: 'Password & Key Safe (Vault)',
    role: 'Locks away API keys, passwords & certs',
    simpleAnalogy: 'Like a bank safety-deposit box that hands workers a temporary badge instead of writing the vault code on sticky notes.',
    purpose:
      'Encrypted vault storing database passwords, Stripe API keys, and SSL keys safely outside Git code, with automatic rotation.',
    howItWorks:
      'Servers prove their identity via IAM/Kubernetes roles at startup and fetch short-lived decrypted secrets straight into memory.',
    whenToUse: [
      'Keeping DB passwords, JWT secrets, and third-party API keys out of Git',
      'Automatically rotating keys every 30 days for SOC2/security compliance',
    ],
    connectsWith: ['Server', 'Container Manager (Kubernetes)', 'Security Activity Log (Audit)'],
    scalingTip:
      'Never commit `.env` secrets to GitHub—fetch secrets at deploy/runtime from Secrets Manager or HashiCorp Vault.',
    examples: 'AWS Secrets Manager, HashiCorp Vault, Doppler, KMS',
    column: 5,
    category: 'devops',
    accentClass: 'border-l-amber-600',
    badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  },
  {
    type: 'service_mesh',
    label: 'Internal Traffic Guard (Mesh)',
    role: 'Encrypts & retries private calls between servers',
    simpleAnalogy: 'Like diplomatic couriers carrying locked briefcases between internal government offices automatically.',
    purpose:
      'Adds tiny sidecar helpers beside Kubernetes containers to enforce mutual TLS encryption, smart retries, and traffic splitting automatically.',
    howItWorks:
      'Intercepts server-to-server calls inside the cluster to add zero-trust encryption and canary routing (send 5% to v2) without app code changes.',
    whenToUse: [
      'Strict zero-trust mTLS encryption between many internal microservices',
      'Canary testing (5% -> 50% -> 100%) and automatic circuit breaking',
    ],
    connectsWith: ['Container Manager (Kubernetes)', 'Server', 'Health & Logs Monitor'],
    scalingTip:
      'Only add a Service Mesh once you have 10+ microservices needing mTLS or fine-grained canary traffic control.',
    examples: 'Istio, Linkerd, Cilium, AWS App Mesh',
    column: 2,
    category: 'devops',
    accentClass: 'border-l-cyan-600',
    badgeClass: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
  },
  {
    type: 'feature_flags',
    label: 'Live Feature Switch (Flags)',
    role: 'Turns new features on/off without redeploying',
    simpleAnalogy: 'Like circuit-breaker switches in a house letting you turn on one room’s lights or flip them off instantly if a bulb flickers.',
    purpose:
      'Lets your team ship code hidden behind a live toggle—enable new features for 5% of beta users or turn off a buggy feature in 1 second.',
    howItWorks:
      'Your App or Server checks lightweight cached rules in <1ms to decide which UI, algorithm, or plan tier a specific user sees.',
    whenToUse: [
      'Safe gradual rollouts (internal team -> 5% -> 100%) with instant kill switches',
      'Running A/B experiments and controlling Pro vs. Free tier features',
    ],
    connectsWith: ['User App (Client)', 'Server', 'Auto Build & Deploy (CI/CD)'],
    scalingTip:
      'Clean up old feature flags once a launch hits 100% so your codebase stays easy for beginners and teammates to read.',
    examples: 'LaunchDarkly, PostHog, Statsig, Flagsmith',
    column: 5,
    category: 'devops',
    accentClass: 'border-l-violet-500',
    badgeClass: 'bg-violet-500/10 text-violet-700 dark:text-violet-300',
  },
  {
    type: 'audit_log',
    label: 'Security Activity Log (Audit)',
    role: 'Uneditable record of who did what & when',
    simpleAnalogy: 'Like a bank’s tamper-proof security camera tape showing every time someone opened the safe.',
    purpose:
      'Records an unchangeable history of sensitive actions—admin logins, permission edits, refunds, and data exports—for security & compliance.',
    howItWorks:
      'Appends signed JSON records into write-only storage and SIEM tools so even a hacked server cannot erase what happened.',
    whenToUse: [
      'Tracking “who deleted this customer?” or “who changed billing permissions?”',
      'Passing enterprise SOC2, HIPAA, or PCI security audits',
    ],
    connectsWith: ['Login & Auth', 'Server', 'Health & Logs Monitor'],
    scalingTip:
      'Stream audit events to separate write-once storage (S3 Object Lock or CloudTrail) so attackers cannot delete their tracks.',
    examples: 'AWS CloudTrail, Datadog SIEM, Splunk, Grafana Loki',
    column: 5,
    category: 'devops',
    accentClass: 'border-l-slate-600',
    badgeClass: 'bg-slate-500/10 text-slate-700 dark:text-slate-300',
  },

  // Workflow Automation & AI
  {
    type: 'webhook',
    label: 'Instant Trigger (Webhook)',
    role: 'URL ping that wakes up your app on events',
    simpleAnalogy: 'Like leaving your phone number with a shop so they text you immediately when your package arrives instead of you calling every hour.',
    purpose:
      'Receives real-time HTTP notifications from apps like Stripe, GitHub, or Shopify the exact moment something happens.',
    howItWorks:
      'External app sends a signed POST JSON payload to your Webhook URL -> your Server verifies the signature and triggers follow-up workflows.',
    whenToUse: [
      'Reacting instantly to “Stripe Payment Succeeded” or “GitHub PR Merged”',
      'Starting n8n automations, Serverless Functions, or customer alerts',
    ],
    connectsWith: ['Payment Processor', 'Visual Automation (n8n)', 'Serverless Function (Lambda)'],
    scalingTip:
      'Reply HTTP 200 immediately after validating & queuing the webhook payload—otherwise external services may timeout and resend duplicates.',
    examples: 'Stripe Webhooks, GitHub Hooks, Shopify Webhooks',
    column: 1,
    category: 'automation',
    accentClass: 'border-l-cyan-600',
    badgeClass: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
  },
  {
    type: 'n8n',
    label: 'Visual Automation (n8n)',
    role: 'Drag-and-drop workflow builder for apps & AI',
    simpleAnalogy: 'Like connecting digital Lego blocks: “When a form is submitted -> ask AI to summarize -> save to DB -> message Slack.”',
    purpose:
      'Visual node-based automation engine that connects APIs, databases, webhooks, and AI agents with branching logic and error retries.',
    howItWorks:
      'Listens for a Webhook or Timer trigger, passes JSON step-by-step through visual nodes, calls AI or HTTP APIs, and logs every execution.',
    whenToUse: [
      'Building AI customer support flows, lead enrichment, and ops automations fast',
      'Self-hosting private data workflows you want full control over',
    ],
    connectsWith: ['Instant Trigger (Webhook)', 'AI Assistant (LLM Agent)', 'Main Database'],
    scalingTip:
      'For high webhook volume in self-hosted n8n, enable Queue Mode backed by Redis so multiple workers run flows in parallel.',
    examples: 'n8n Self-Hosted, n8n Cloud, Activepieces',
    column: 2,
    category: 'automation',
    accentClass: 'border-l-rose-500',
    badgeClass: 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
  },
  {
    type: 'zapier_make',
    label: 'No-Code Connector (Zapier/Make)',
    role: 'Links Slack, Sheets, CRM & email without code',
    simpleAnalogy: 'Like a universal power adapter connecting thousands of popular office apps together in minutes.',
    purpose:
      'Cloud no-code automation platform bridging 5,000+ SaaS tools (HubSpot, Google Sheets, Gmail, Notion, Slack) with zero programming.',
    howItWorks:
      'Watches for an event in App A (“New Typeform Lead”) and automatically creates or updates records in App B and App C.',
    whenToUse: [
      'Marketing, sales, and operations teams automating SaaS busywork without engineers',
      'Quick MVPs validating workflows before building custom backend code',
    ],
    connectsWith: ['Instant Trigger (Webhook)', 'Alerts (Email / Push / SMS)', 'Server'],
    scalingTip:
      'If a workflow grows to millions of runs per month, migrate hot steps to a Task Queue + Server or Webhook worker to save task fees.',
    examples: 'Zapier, Make.com, Pipedream, Workato',
    column: 2,
    category: 'automation',
    accentClass: 'border-l-orange-500',
    badgeClass: 'bg-orange-500/10 text-orange-700 dark:text-orange-300',
  },
  {
    type: 'temporal_workflow',
    label: 'Long-Running Flow (Temporal)',
    role: 'Keeps multi-step processes safe over days',
    simpleAnalogy: 'Like a video game auto-save after every room—if the power goes out mid-quest, it picks up cleanly without restarting.',
    purpose:
      'Durable code workflow engine for multi-step processes (onboarding, order sagas, refunds, trial timers) that can wait days or recover from crashes.',
    howItWorks:
      'Saves every step’s result in durable history; if a server crashes halfway through charging and shipping, Temporal resumes or undoes cleanly.',
    whenToUse: [
      'Payment/booking sagas where failed steps must automatically refund previous ones',
      'Waiting 7 days to send a trial-ending email or waiting for human approval',
    ],
    connectsWith: ['Server', 'Payment Processor', 'Background Job Worker'],
    scalingTip:
      'Ensure workflow activities are idempotent (safe to retry) so automatic crash recovery never double-charges a customer.',
    examples: 'Temporal, Inngest, AWS Step Functions, Trigger.dev',
    column: 2,
    category: 'automation',
    accentClass: 'border-l-indigo-600',
    badgeClass: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
  },
  {
    type: 'airflow_etl',
    label: 'Data Pipeline (Airflow ETL)',
    role: 'Scheduled jobs that clean & move data',
    simpleAnalogy: 'Like an overnight factory conveyor belt washing raw ingredients, sorting them cleanly, and stocking the warehouse.',
    purpose:
      'Schedules step-by-step data pipelines (DAGs) to extract raw records, clean/transform them, generate AI embeddings, and load warehouses.',
    howItWorks:
      'Runs dependent tasks in strict order every hour/night—retrying failed steps and alerting data teams if upstream data looks broken.',
    whenToUse: [
      'Syncing daily data from SQL/Stripe into an Analytics Warehouse',
      'Chunking & embedding company PDFs into an AI Memory DB (Vector)',
    ],
    connectsWith: ['Table Database (SQL)', 'Analytics Warehouse', 'AI Memory DB (Vector)'],
    scalingTip:
      'Design each ETL run to overwrite/upsert a specific date partition cleanly so re-running yesterday’s job never duplicates rows.',
    examples: 'Apache Airflow, Dagster, Prefect, dbt',
    column: 3,
    category: 'automation',
    accentClass: 'border-l-teal-500',
    badgeClass: 'bg-teal-500/10 text-teal-700 dark:text-teal-300',
  },
  {
    type: 'rpa_bot',
    label: 'Browser Click Bot (RPA)',
    role: 'Automatically clicks forms, scrapes & exports UIs',
    simpleAnalogy: 'Like a tireless digital assistant opening a browser, typing into legacy forms, downloading PDFs, and clicking Save.',
    purpose:
      'Controls headless web browsers to automate portals, invoice downloads, QA testing, or legacy software that doesn’t offer an API.',
    howItWorks:
      'Launches Chromium workers via Playwright/Puppeteer, logs in cleanly, extracts structured data or generates PDFs, and passes results downstream.',
    whenToUse: [
      'Connecting with government/bank/partner portals that lack REST APIs',
      'Automated end-to-end QA testing or rendering complex dashboards to PDF',
    ],
    connectsWith: ['Task Queue', 'Visual Automation (n8n)', 'File & Media Storage'],
    scalingTip:
      'Run browser bots inside isolated Background Workers with memory caps—headless browsers consume much more RAM than normal API servers.',
    examples: 'Playwright, Puppeteer, Browserbase, UiPath',
    column: 2,
    category: 'automation',
    accentClass: 'border-l-purple-600',
    badgeClass: 'bg-purple-500/10 text-purple-700 dark:text-purple-300',
  },
  {
    type: 'cron',
    label: 'Timer Schedule (Cron Job)',
    role: 'Runs tasks on a clock (hourly, daily, nightly)',
    simpleAnalogy: 'Like setting an alarm clock at 2:00 AM every night to automatically lock up and sweep the floors.',
    purpose:
      'Triggers recurring jobs on an exact time schedule—sending morning digests, expiring trials, billing renewals, or cleaning old temp files.',
    howItWorks:
      'A reliable scheduler watches the clock and drops jobs onto a Queue or calls a Server/n8n endpoint when the schedule fires.',
    whenToUse: [
      'Nightly subscription billing, daily summary emails, and stale-data cleanup',
      'Periodic syncing with external partner APIs that lack Webhooks',
    ],
    connectsWith: ['Task Queue', 'Visual Automation (n8n)', 'Background Job Worker'],
    scalingTip:
      'Keep your Cron trigger lightweight: have it drop work items into a Task Queue rather than doing heavy work inside one single timer process.',
    examples: 'AWS EventBridge Scheduler, Kubernetes CronJob, Inngest Cron',
    column: 3,
    category: 'automation',
    accentClass: 'border-l-amber-500',
    badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  },
  {
    type: 'ai_agent',
    label: 'AI Assistant (LLM Agent)',
    role: 'Smart AI brain that reads, decides & uses tools',
    simpleAnalogy: 'Like a smart intern who reads your company handbook, checks the database tools you allow, and drafts the answer.',
    purpose:
      'Powered by LLMs (Gemini, Claude, GPT) to summarize tickets, classify text, query company docs (RAG), and invoke approved backend tools.',
    howItWorks:
      'Reads the prompt -> fetches relevant facts from AI Memory DB (Vector) -> optionally calls APIs/tools -> streams a structured answer back.',
    whenToUse: [
      'Support copilots, document Q&A, smart ticket routing, and structured data extraction',
      'Multi-step research workflows inside n8n, LangGraph, or backend Servers',
    ],
    connectsWith: ['AI Memory DB (Vector)', 'Server', 'Visual Automation (n8n)'],
    scalingTip:
      'Stream AI replies back via SSE/WebSocket so users see words right away, and run heavy batch AI jobs in a Background Worker Queue.',
    examples: 'Gemini, Claude, OpenAI, LangGraph, Vercel AI SDK',
    column: 2,
    category: 'automation',
    accentClass: 'border-l-emerald-500',
    badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  },
]

export const MODULE_MAP: Record<ModuleType, ModuleDefinition> = Object.fromEntries(
  MODULE_DEFINITIONS.map((def) => [def.type, def]),
) as Record<ModuleType, ModuleDefinition>

export const DETAIL_LEVEL_META: Record<
  DesignDetailLevel,
  { label: string; badge: string; description: string }
> = {
  low: {
    label: 'Low Level',
    badge: 'MVP · 5–6 nodes',
    description: 'Simple, clean MVP with essential client, core services, and primary storage.',
  },
  mid: {
    label: 'Mid Level',
    badge: 'Balanced · 8–10 nodes',
    description: 'Adds load balancing, API gateway, caching, and async queues for reliability.',
  },
  high: {
    label: 'High Level',
    badge: 'Full Scale · 11–14 nodes',
    description: 'Full production architecture with CDN, search, replicas, storage, and monitoring.',
  },
}

const TYPE_ALIASES: Record<string, ModuleType> = {
  client: 'client',
  web: 'client',
  mobile: 'client',
  frontend: 'client',
  dns: 'dns',
  route53: 'dns',
  geodns: 'dns',
  cdn: 'cdn',
  firewall: 'firewall',
  waf: 'firewall',
  ddos: 'firewall',
  reverse_proxy: 'reverse_proxy',
  'reverse proxy': 'reverse_proxy',
  nginx: 'reverse_proxy',
  proxy: 'reverse_proxy',
  load_balancer: 'load_balancer',
  'load balancer': 'load_balancer',
  'load-balancer': 'load_balancer',
  loadbalancer: 'load_balancer',
  lb: 'load_balancer',
  api_gateway: 'api_gateway',
  'api gateway': 'api_gateway',
  'api-gateway': 'api_gateway',
  gateway: 'api_gateway',
  auth: 'auth',
  authentication: 'auth',
  cognito: 'auth',
  service: 'service',
  server: 'service',
  api: 'service',
  backend: 'service',
  websocket: 'websocket',
  ws: 'websocket',
  wss: 'websocket',
  realtime: 'websocket',
  worker: 'worker',
  celery: 'worker',
  consumer: 'worker',
  cache: 'cache',
  redis: 'cache',
  elasticache: 'cache',
  queue: 'queue',
  'message queue': 'queue',
  event_stream: 'event_stream',
  'event stream': 'event_stream',
  kafka: 'event_stream',
  kinesis: 'event_stream',
  redpanda: 'event_stream',
  stream: 'event_stream',
  search: 'search',
  elasticsearch: 'search',
  opensearch: 'search',
  payment_gateway: 'payment_gateway',
  payment: 'payment_gateway',
  payments: 'payment_gateway',
  stripe: 'payment_gateway',
  razorpay: 'payment_gateway',
  notifications: 'notifications',
  notification: 'notifications',
  database: 'database',
  db: 'database',
  vector_db: 'vector_db',
  'vector db': 'vector_db',
  vector: 'vector_db',
  pinecone: 'vector_db',
  pgvector: 'vector_db',
  qdrant: 'vector_db',
  data_warehouse: 'data_warehouse',
  'data warehouse': 'data_warehouse',
  warehouse: 'data_warehouse',
  olap: 'data_warehouse',
  snowflake: 'data_warehouse',
  bigquery: 'data_warehouse',
  clickhouse: 'data_warehouse',
  object_storage: 'object_storage',
  'object storage': 'object_storage',
  'object-storage': 'object_storage',
  storage: 'object_storage',
  secrets_vault: 'secrets_vault',
  secrets: 'secrets_vault',
  vault: 'secrets_vault',
  kms: 'secrets_vault',
  monitoring: 'monitoring',
  observability: 'monitoring',
  metrics: 'monitoring',
  cloudwatch: 'monitoring',

  // AWS aliases
  aws_lambda: 'aws_lambda',
  lambda: 'aws_lambda',
  serverless: 'aws_lambda',
  aws_ec2: 'aws_ec2',
  ec2: 'aws_ec2',
  vm: 'aws_ec2',
  aws_s3: 'aws_s3',
  s3: 'aws_s3',
  bucket: 'aws_s3',
  aws_rds: 'aws_rds',
  rds: 'aws_rds',
  aurora: 'aws_rds',
  aws_dynamodb: 'aws_dynamodb',
  dynamodb: 'aws_dynamodb',
  nosql: 'aws_dynamodb',
  aws_sqs_sns: 'aws_sqs_sns',
  sqs: 'aws_sqs_sns',
  sns: 'aws_sqs_sns',
  eventbridge: 'aws_sqs_sns',
  aws_cloudfront: 'aws_cloudfront',
  cloudfront: 'aws_cloudfront',
  aws_vpc: 'aws_vpc',
  vpc: 'aws_vpc',

  // Containers & DevOps
  docker: 'docker',
  container: 'docker',
  ecs: 'docker',
  kubernetes: 'kubernetes',
  k8s: 'kubernetes',
  eks: 'kubernetes',
  terraform: 'terraform',
  iac: 'terraform',
  cicd: 'cicd',
  'ci/cd': 'cicd',
  pipeline: 'cicd',
  github_actions: 'cicd',

  // Automation & AI
  n8n: 'n8n',
  workflow: 'n8n',
  zapier_make: 'zapier_make',
  zapier: 'zapier_make',
  make: 'zapier_make',
  pipedream: 'zapier_make',
  temporal_workflow: 'temporal_workflow',
  temporal: 'temporal_workflow',
  step_functions: 'temporal_workflow',
  inngest: 'temporal_workflow',
  saga: 'temporal_workflow',
  airflow_etl: 'airflow_etl',
  airflow: 'airflow_etl',
  etl: 'airflow_etl',
  elt: 'airflow_etl',
  dagster: 'airflow_etl',
  prefect: 'airflow_etl',
  dbt: 'airflow_etl',
  rpa_bot: 'rpa_bot',
  rpa: 'rpa_bot',
  playwright: 'rpa_bot',
  puppeteer: 'rpa_bot',
  scraper: 'rpa_bot',
  webhook: 'webhook',
  trigger: 'webhook',
  cron: 'cron',
  scheduler: 'cron',
  ai_agent: 'ai_agent',
  ai: 'ai_agent',
  llm: 'ai_agent',
  agent: 'ai_agent',
  graphql_api: 'graphql_api',
  graphql: 'graphql_api',
  apollo: 'graphql_api',
  hasura: 'graphql_api',
  bff: 'graphql_api',
  postgres_sql: 'postgres_sql',
  postgres: 'postgres_sql',
  postgresql: 'postgres_sql',
  mysql: 'postgres_sql',
  sql: 'postgres_sql',
  mongodb_nosql: 'mongodb_nosql',
  mongodb: 'mongodb_nosql',
  mongo: 'mongodb_nosql',
  firestore: 'mongodb_nosql',
  timeseries_db: 'timeseries_db',
  timescaledb: 'timeseries_db',
  influxdb: 'timeseries_db',
  timeseries: 'timeseries_db',
  graph_db: 'graph_db',
  neo4j: 'graph_db',
  neptune: 'graph_db',
  graph: 'graph_db',
  service_mesh: 'service_mesh',
  istio: 'service_mesh',
  linkerd: 'service_mesh',
  mesh: 'service_mesh',
  feature_flags: 'feature_flags',
  launchdarkly: 'feature_flags',
  flags: 'feature_flags',
  audit_log: 'audit_log',
  siem: 'audit_log',
  cloudtrail: 'audit_log',
  audit: 'audit_log',
}

export function normalizeModuleType(raw: string | undefined): ModuleType {
  if (!raw) return 'service'
  const key = raw.trim().toLowerCase()
  return TYPE_ALIASES[key] ?? 'service'
}
