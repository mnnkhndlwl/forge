--
-- PostgreSQL database dump
--

\restrict ZGvgegtB9YYoc6zifzR0leCNPsNR3L0S4wjmvYRtRbphe7OJM0alaWWPLGMjOYN

-- Dumped from database version 16.14
-- Dumped by pg_dump version 16.14

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: attempt_status; Type: TYPE; Schema: public; Owner: forge
--

CREATE TYPE public.attempt_status AS ENUM (
    'running',
    'passed',
    'failed',
    'error'
);


ALTER TYPE public.attempt_status OWNER TO forge;

--
-- Name: node_kind; Type: TYPE; Schema: public; Owner: forge
--

CREATE TYPE public.node_kind AS ENUM (
    'lesson',
    'challenge'
);


ALTER TYPE public.node_kind OWNER TO forge;

--
-- Name: progress_status; Type: TYPE; Schema: public; Owner: forge
--

CREATE TYPE public.progress_status AS ENUM (
    'locked',
    'unlocked',
    'passed'
);


ALTER TYPE public.progress_status OWNER TO forge;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: acts; Type: TABLE; Schema: public; Owner: forge
--

CREATE TABLE public.acts (
    id text NOT NULL,
    "order" integer NOT NULL,
    slug text NOT NULL,
    title text NOT NULL,
    summary text DEFAULT ''::text NOT NULL
);


ALTER TABLE public.acts OWNER TO forge;

--
-- Name: attempts; Type: TABLE; Schema: public; Owner: forge
--

CREATE TABLE public.attempts (
    id text NOT NULL,
    user_id text NOT NULL,
    challenge_id text NOT NULL,
    submitted_code text NOT NULL,
    status public.attempt_status DEFAULT 'running'::public.attempt_status NOT NULL,
    score integer,
    tokens_used integer,
    latency_ms integer,
    result_json jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.attempts OWNER TO forge;

--
-- Name: challenges; Type: TABLE; Schema: public; Owner: forge
--

CREATE TABLE public.challenges (
    id text NOT NULL,
    node_id text NOT NULL,
    brief_path text NOT NULL,
    scaffold_path text NOT NULL,
    eval_path text NOT NULL,
    budget_max_tokens integer NOT NULL,
    budget_max_latency_ms integer NOT NULL,
    pass_bar integer NOT NULL
);


ALTER TABLE public.challenges OWNER TO forge;

--
-- Name: nodes; Type: TABLE; Schema: public; Owner: forge
--

CREATE TABLE public.nodes (
    id text NOT NULL,
    act_id text NOT NULL,
    "order" integer NOT NULL,
    slug text NOT NULL,
    title text NOT NULL,
    kind public.node_kind NOT NULL,
    prereq_node_id text
);


ALTER TABLE public.nodes OWNER TO forge;

--
-- Name: progress; Type: TABLE; Schema: public; Owner: forge
--

CREATE TABLE public.progress (
    id integer NOT NULL,
    user_id text NOT NULL,
    node_id text NOT NULL,
    status public.progress_status DEFAULT 'locked'::public.progress_status NOT NULL
);


ALTER TABLE public.progress OWNER TO forge;

--
-- Name: progress_id_seq; Type: SEQUENCE; Schema: public; Owner: forge
--

CREATE SEQUENCE public.progress_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.progress_id_seq OWNER TO forge;

--
-- Name: progress_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: forge
--

ALTER SEQUENCE public.progress_id_seq OWNED BY public.progress.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: forge
--

CREATE TABLE public.users (
    id text NOT NULL,
    github_id text,
    name text,
    avatar_url text,
    email text,
    xp integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.users OWNER TO forge;

--
-- Name: progress id; Type: DEFAULT; Schema: public; Owner: forge
--

ALTER TABLE ONLY public.progress ALTER COLUMN id SET DEFAULT nextval('public.progress_id_seq'::regclass);


--
-- Data for Name: acts; Type: TABLE DATA; Schema: public; Owner: forge
--

COPY public.acts (id, "order", slug, title, summary) FROM stdin;
act-1-first-contact	1	first-contact	First Contact	LLM mental model, structured outputs, prompt engineering. You make first contact with the model.
act-2-the-index	2	the-index	The Index	Embeddings, vector databases, RAG. Build search from primitives.
act-3-hands	3	hands	Hands	Tool use and building your own MCP server. Give agents hands.
act-4-awakening	4	awakening	Awakening	The agent loop: ReAct, plan/act/observe. Build Claw's core.
act-5-prod-war	5	prod-war	Prod War	Evals, observability, guardrails, cost control. Ship agents to prod.
act-6-frontier	6	frontier	Frontier	Multi-agent, fine-tune vs RAG, interview prep. The cutting edge.
\.


--
-- Data for Name: attempts; Type: TABLE DATA; Schema: public; Owner: forge
--

COPY public.attempts (id, user_id, challenge_id, submitted_code, status, score, tokens_used, latency_ms, result_json, created_at) FROM stdin;
\.


--
-- Data for Name: challenges; Type: TABLE DATA; Schema: public; Owner: forge
--

COPY public.challenges (id, node_id, brief_path, scaffold_path, eval_path, budget_max_tokens, budget_max_latency_ms, pass_bar) FROM stdin;
structured-extractor	node-first-contact-the-extractor	challenges/structured-extractor/brief.md	challenges/structured-extractor/scaffold	challenges/structured-extractor/eval.ts	1500	8000	80
json-mode	node-first-contact-json-mode	challenges/json-mode/brief.md	challenges/json-mode/scaffold	challenges/json-mode/eval.ts	1200	6000	75
embedding-basics	node-the-index-embedding-basics	challenges/embedding-basics/brief.md	challenges/embedding-basics/scaffold	challenges/embedding-basics/eval.ts	2000	10000	75
rag-builder	node-the-index-rag-builder	challenges/rag-builder/brief.md	challenges/rag-builder/scaffold	challenges/rag-builder/eval.ts	3000	12000	70
tool-use	node-hands-tool-use	challenges/tool-use/brief.md	challenges/tool-use/scaffold	challenges/tool-use/eval.ts	1800	9000	75
mcp-server	node-hands-mcp-server	challenges/mcp-server/brief.md	challenges/mcp-server/scaffold	challenges/mcp-server/eval.ts	2500	11000	70
agent-loop	node-awakening-agent-loop	challenges/agent-loop/brief.md	challenges/agent-loop/scaffold	challenges/agent-loop/eval.ts	2200	10000	75
claw-core	node-awakening-claw-core	challenges/claw-core/brief.md	challenges/claw-core/scaffold	challenges/claw-core/eval.ts	4000	15000	70
eval-gate	node-prod-war-eval-gate	challenges/eval-gate/brief.md	challenges/eval-gate/scaffold	challenges/eval-gate/eval.ts	2000	10000	75
cost-control	node-prod-war-cost-control	challenges/cost-control/brief.md	challenges/cost-control/scaffold	challenges/cost-control/eval.ts	1500	8000	75
multi-agent	node-frontier-multi-agent	challenges/multi-agent/brief.md	challenges/multi-agent/scaffold	challenges/multi-agent/eval.ts	3500	14000	70
ship-ready	node-frontier-ship-ready	challenges/ship-ready/brief.md	challenges/ship-ready/scaffold	challenges/ship-ready/eval.ts	2500	12000	70
\.


--
-- Data for Name: nodes; Type: TABLE DATA; Schema: public; Owner: forge
--

COPY public.nodes (id, act_id, "order", slug, title, kind, prereq_node_id) FROM stdin;
node-first-contact-the-extractor	act-1-first-contact	1	the-extractor	The Extractor	challenge	\N
node-first-contact-json-mode	act-1-first-contact	2	json-mode	JSON Mode	lesson	node-first-contact-the-extractor
node-the-index-embedding-basics	act-2-the-index	1	embedding-basics	Embedding Basics	challenge	node-first-contact-json-mode
node-the-index-rag-builder	act-2-the-index	2	rag-builder	RAG Builder	challenge	node-the-index-embedding-basics
node-hands-tool-use	act-3-hands	1	tool-use	Tool Use	challenge	node-the-index-rag-builder
node-hands-mcp-server	act-3-hands	2	mcp-server	MCP Server	challenge	node-hands-tool-use
node-awakening-agent-loop	act-4-awakening	1	agent-loop	Agent Loop	challenge	node-hands-mcp-server
node-awakening-claw-core	act-4-awakening	2	claw-core	Claw Core	challenge	node-awakening-agent-loop
node-prod-war-eval-gate	act-5-prod-war	1	eval-gate	Eval Gate	challenge	node-awakening-claw-core
node-prod-war-cost-control	act-5-prod-war	2	cost-control	Cost Control	challenge	node-prod-war-eval-gate
node-frontier-multi-agent	act-6-frontier	1	multi-agent	Multi-Agent	challenge	node-prod-war-cost-control
node-frontier-ship-ready	act-6-frontier	2	ship-ready	Ship Ready	challenge	node-frontier-multi-agent
\.


--
-- Data for Name: progress; Type: TABLE DATA; Schema: public; Owner: forge
--

COPY public.progress (id, user_id, node_id, status) FROM stdin;
85	dev:dev-builder	node-first-contact-the-extractor	unlocked
86	dev:dev-builder	node-first-contact-json-mode	unlocked
87	dev:dev-builder	node-the-index-embedding-basics	unlocked
88	dev:dev-builder	node-the-index-rag-builder	unlocked
89	dev:dev-builder	node-hands-tool-use	unlocked
90	dev:dev-builder	node-hands-mcp-server	unlocked
91	dev:dev-builder	node-awakening-agent-loop	unlocked
92	dev:dev-builder	node-awakening-claw-core	unlocked
93	dev:dev-builder	node-prod-war-eval-gate	unlocked
94	dev:dev-builder	node-prod-war-cost-control	unlocked
95	dev:dev-builder	node-frontier-multi-agent	unlocked
96	dev:dev-builder	node-frontier-ship-ready	unlocked
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: forge
--

COPY public.users (id, github_id, name, avatar_url, email, xp, created_at) FROM stdin;
dev:smoke-tester	\N	Smoke Tester	\N	dev:smoke-tester@forge.local	0	2026-06-18 19:34:13.362499+00
dev:e2e-tester	\N	E2E Tester	\N	dev:e2e-tester@forge.local	100	2026-06-18 19:50:38.990151+00
dev:manan	\N	Manan	\N	dev:manan@forge.local	0	2026-06-18 19:54:34.502457+00
dev:beginner	\N	Beginner	\N	dev:beginner@forge.local	0	2026-06-18 20:08:14.449469+00
dev:test-user	\N	Test User	\N	dev:test-user@forge.local	0	2026-06-18 20:32:54.770503+00
dev:dev-builder	\N	Dev Builder	\N	dev:dev-builder@forge.local	0	2026-06-18 20:00:24.072365+00
\.


--
-- Name: progress_id_seq; Type: SEQUENCE SET; Schema: public; Owner: forge
--

SELECT pg_catalog.setval('public.progress_id_seq', 96, true);


--
-- Name: acts acts_pkey; Type: CONSTRAINT; Schema: public; Owner: forge
--

ALTER TABLE ONLY public.acts
    ADD CONSTRAINT acts_pkey PRIMARY KEY (id);


--
-- Name: acts acts_slug_unique; Type: CONSTRAINT; Schema: public; Owner: forge
--

ALTER TABLE ONLY public.acts
    ADD CONSTRAINT acts_slug_unique UNIQUE (slug);


--
-- Name: attempts attempts_pkey; Type: CONSTRAINT; Schema: public; Owner: forge
--

ALTER TABLE ONLY public.attempts
    ADD CONSTRAINT attempts_pkey PRIMARY KEY (id);


--
-- Name: challenges challenges_node_id_unique; Type: CONSTRAINT; Schema: public; Owner: forge
--

ALTER TABLE ONLY public.challenges
    ADD CONSTRAINT challenges_node_id_unique UNIQUE (node_id);


--
-- Name: challenges challenges_pkey; Type: CONSTRAINT; Schema: public; Owner: forge
--

ALTER TABLE ONLY public.challenges
    ADD CONSTRAINT challenges_pkey PRIMARY KEY (id);


--
-- Name: nodes nodes_pkey; Type: CONSTRAINT; Schema: public; Owner: forge
--

ALTER TABLE ONLY public.nodes
    ADD CONSTRAINT nodes_pkey PRIMARY KEY (id);


--
-- Name: nodes nodes_slug_unique; Type: CONSTRAINT; Schema: public; Owner: forge
--

ALTER TABLE ONLY public.nodes
    ADD CONSTRAINT nodes_slug_unique UNIQUE (slug);


--
-- Name: progress progress_pkey; Type: CONSTRAINT; Schema: public; Owner: forge
--

ALTER TABLE ONLY public.progress
    ADD CONSTRAINT progress_pkey PRIMARY KEY (id);


--
-- Name: users users_github_id_unique; Type: CONSTRAINT; Schema: public; Owner: forge
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_github_id_unique UNIQUE (github_id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: forge
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: progress_user_node_unique; Type: INDEX; Schema: public; Owner: forge
--

CREATE UNIQUE INDEX progress_user_node_unique ON public.progress USING btree (user_id, node_id);


--
-- Name: attempts attempts_challenge_id_challenges_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: forge
--

ALTER TABLE ONLY public.attempts
    ADD CONSTRAINT attempts_challenge_id_challenges_id_fk FOREIGN KEY (challenge_id) REFERENCES public.challenges(id) ON DELETE CASCADE;


--
-- Name: attempts attempts_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: forge
--

ALTER TABLE ONLY public.attempts
    ADD CONSTRAINT attempts_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: challenges challenges_node_id_nodes_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: forge
--

ALTER TABLE ONLY public.challenges
    ADD CONSTRAINT challenges_node_id_nodes_id_fk FOREIGN KEY (node_id) REFERENCES public.nodes(id) ON DELETE CASCADE;


--
-- Name: nodes nodes_act_id_acts_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: forge
--

ALTER TABLE ONLY public.nodes
    ADD CONSTRAINT nodes_act_id_acts_id_fk FOREIGN KEY (act_id) REFERENCES public.acts(id) ON DELETE CASCADE;


--
-- Name: progress progress_node_id_nodes_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: forge
--

ALTER TABLE ONLY public.progress
    ADD CONSTRAINT progress_node_id_nodes_id_fk FOREIGN KEY (node_id) REFERENCES public.nodes(id) ON DELETE CASCADE;


--
-- Name: progress progress_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: forge
--

ALTER TABLE ONLY public.progress
    ADD CONSTRAINT progress_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict ZGvgegtB9YYoc6zifzR0leCNPsNR3L0S4wjmvYRtRbphe7OJM0alaWWPLGMjOYN

