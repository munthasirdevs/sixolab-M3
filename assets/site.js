(() => {
  // src/paths.mjs
  function relativeSitePath(path, root) {
    if (!path.startsWith("/") || path.startsWith("//")) return path;
    return root + path.replace(/\/(?=[?#]|$)/, "/index.html").slice(1);
  }

  // src/ui.mjs
  var sitePath = (path) => relativeSitePath(path, document.documentElement.dataset.root);
  var configRequest;
  function loadConfig() {
    if (location.protocol === "file:") return Promise.resolve({});
    configRequest ??= fetch(sitePath("/assets/config.json")).then((response) => response.ok ? response.json() : {}).catch(() => ({}));
    return configRequest;
  }
  var $ = (selector, root = document) => root.querySelector(selector);
  var all = (selector, root = document) => [...root.querySelectorAll(selector)];
  var escape = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  var money = (number2) => "BDT " + new Intl.NumberFormat("en-BD", { maximumFractionDigits: 0 }).format(number2);
  var number = (value, precision = 1) => new Intl.NumberFormat("en", { maximumFractionDigits: precision }).format(value);
  var arrow = '<svg class="icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>';
  var read = (key, fallback) => {
    try {
      return JSON.parse(localStorage.getItem("sixolab:" + key)) ?? fallback;
    } catch {
      return fallback;
    }
  };
  var save = (key, value) => {
    try {
      localStorage.setItem("sixolab:" + key, JSON.stringify(value));
    } catch {
      return false;
    }
    return true;
  };
  var option = (value, text, selected) => `<option value="${escape(value)}"${value === selected ? " selected" : ""}>${escape(text)}</option>`;
  var field = (label, input, wide = false) => `<label class="field${wide ? " field--wide" : ""}"><span>${label}</span>${input}</label>`;
  var button = (copy, id, style = "quiet") => `<button type="button" class="button button--${style} button--small" data-action="${id}">${copy}</button>`;
  var link = (copy, href, style = "secondary") => `<a href="${sitePath(href)}" class="button button--${style}">${copy}${arrow}</a>`;
  var choices = (title, name, items, checked) => `<fieldset><legend>${title}</legend><div class="form-choices">${items.map((item) => `<label class="choice"><input type="checkbox" name="${name}" value="${escape(item)}"${checked.includes(item) ? " checked" : ""}> ${escape(item)}</label>`).join("")}</div></fieldset>`;
  function download(filename, data, type = "application/json") {
    const url = URL.createObjectURL(new Blob([typeof data === "string" ? data : JSON.stringify(data, null, 2)], { type }));
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  async function copyText(value) {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(value);
        return true;
      } catch {
      }
    }
    const field2 = document.createElement("textarea");
    field2.value = value;
    field2.style.position = "fixed";
    field2.style.left = "-100vw";
    document.body.append(field2);
    field2.select();
    try {
      return document.execCommand("copy");
    } finally {
      field2.remove();
    }
  }

  // src/catalog.mjs
  var entries = [
    ["presence", "Business presence", "Websites & portals", "A clear digital entry point for customers and teams.", "Visitors struggle to find the right offer, information, or next step.", "Corporate sites, landing pages, portals, and multilingual content.", "Audiences, content, user journeys, and existing hosting.", "CMS, analytics, forms, and CRM", "Qualified inquiries and task completion", []],
    ["customers", "Customer systems", "CRM & lead routing", "Give every inquiry an owner and a next step.", "Leads arrive through several channels and follow-up depends on memory.", "CRM intake, routing, booking, customer dashboards, and support portals.", "Lead sources, pipeline stages, ownership, and follow-up rules.", "CRM, email, calendars, and support tools", "Lead-to-customer conversion", ["presence"]],
    ["operations", "Operations", "Operations & ERP", "Make operational work visible from request through fulfillment.", "Orders, approvals, and inventory are tracked in different places.", "Inventory, procurement, orders, approvals, and ERP modules.", "Current workflows, roles, inventory records, and exceptions.", "ERP, inventory, and order tools", "Cycle time and fulfillment lead time", ["customers"]],
    ["finance", "Finance & admin", "Finance & administration", "Keep financial records connected to the work they describe.", "Staff manually transfer and reconcile information across systems.", "Invoicing, expense workflows, payment integrations, and reporting.", "Finance controls, records, permissions, and reconciliation rules.", "Accounting, payments, and ERP", "Error rate and reconciliation time", ["operations"]],
    ["automation", "Automation", "Workflow automation", "Reduce repetitive handoffs in a defined process.", "A repeatable step takes staff time and causes avoidable delays.", "Orchestration, alerts, document processing, and API integrations.", "Volumes, exceptions, approvals, and integration access.", "APIs, webhooks, email, and job queues", "Staff-hours per completed task", ["operations"]],
    ["assistive-ai", "AI systems", "Assistive AI", "Help staff work with large volumes of information.", "People repeatedly search, summarize, or route similar material.", "Knowledge search, document analysis, internal assistants, and review workflows.", "Approved data, sensitivity, quality criteria, and human oversight.", "Knowledge bases and approved model providers", "Review time and accuracy", ["operations"]],
    ["analytics", "Intelligence", "Analytics & KPI reporting", "Bring trusted operating metrics into one view.", "Managers spend time reconciling reports before they can act on them.", "KPI definitions, dashboards, pipelines, and business intelligence.", "Data owners, sources, baseline measures, and reporting cadence.", "Databases, CRM, ERP, and BI tools", "Reporting latency and data completeness", ["operations"]],
    ["products", "Digital products", "Custom digital products", "Build software around a workflow that needs its own product.", "Existing tools cannot support an important behavior or operating model.", "SaaS platforms, customer apps, internal tools, and custom platforms.", "Users, workflows, constraints, and acceptance criteria.", "Identity systems, APIs, and hosting", "Task completion and adoption", ["strategy"]],
    ["brand", "Brand & experience", "Brand & digital experience", "Make the business easier to recognize and understand.", "The offer and experience feel inconsistent across channels.", "Identity, UX research, design systems, and creative direction.", "Audience, positioning, content, and existing guidelines.", "CMS and design tools", "Comprehension and task completion", ["strategy"]],
    ["content", "Content & production", "Content production", "Create assets around an agreed campaign or communication goal.", "Campaigns need a consistent visual and editorial direction.", "Video, motion graphics, campaign assets, and commercial content.", "Brief, channels, rights, schedule, and approvals.", "Publishing and asset management tools", "Delivery cadence and engagement quality", ["brand"]],
    ["strategy", "Strategy & advisory", "Systems strategy", "Set priorities before choosing what to build.", "Teams agree a change is needed but lack a shared scope.", "Systems analysis, transformation planning, architecture, and delivery direction.", "Goals, constraints, stakeholders, and current systems.", "Existing documentation and planning tools", "Agreed objectives and milestone progress", []],
    ["support", "Support & growth", "Support & optimization", "Keep a live system reliable as business needs change.", "Issues and improvements become hard to track after launch.", "Maintenance, monitoring, prioritization, and iterative improvements.", "System access, incident history, and service expectations.", "Monitoring, analytics, and issue tracking", "Availability and response time", ["products"]]
  ];
  var moduleList = entries.map(([id, category, title, outcome, problem, examples, inputs, integrations, kpi, dependencies2]) => ({
    id,
    category,
    title,
    outcome,
    problem,
    examples,
    inputs,
    integrations,
    kpi,
    dependencies: dependencies2
  }));
  var moduleById = Object.fromEntries(moduleList.map((entry) => [entry.id, entry]));
  var relationships = [
    { name: "Technology", type: "Discipline", copy: "Software, web systems, AI, automation, and integrations." },
    { name: "Creative", type: "Discipline", copy: "Brand identity, digital experiences, content, and production." },
    { name: "Strategy", type: "Discipline", copy: "Systems analysis, creative direction, and delivery planning." },
    { name: "Gitlink IT Solutions", type: "Technology partner", copy: "A technology partner to SIXOLAB." },
    { name: "Xenon Studios", type: "Creative heritage", copy: "The creative foundation that developed into SIXOLAB." },
    { name: "FameWoven", type: "Website client", copy: "SIXOLAB delivered website work for FameWoven.", href: "/work/famewoven/" }
  ];

  // src/model.mjs
  var SCENARIO_VERSION = 1;
  var CONSENT_VERSION = "2026-11-v1";
  var scenarioFields = [
    { key: "investment", label: "Implementation (BDT)", initial: 15e4, max: 1e9, step: 5e3 },
    { key: "hours", label: "Manual hours per month", initial: 120, max: 1e5, step: 5 },
    { key: "value", label: "Staff-hour value (BDT)", initial: 350, max: 1e5, step: 10 },
    { key: "share", label: "Automation-suitable share (%)", initial: 50, max: 100, step: 1 },
    { key: "effectiveness", label: "Effectiveness (%)", initial: 65, max: 100, step: 1 },
    { key: "months", label: "Horizon (months)", initial: 12, min: 1, max: 60, step: 1 }
  ];
  var scenarioDefault = Object.fromEntries(scenarioFields.map(({ key, initial }) => [key, initial]));
  function normalizeScenario(input = {}) {
    const source = input ?? {};
    return Object.fromEntries(scenarioFields.map(({ key, initial, min = 0, max }) => {
      const item = source[key];
      const value = item !== "" && (typeof item === "string" || typeof item === "number") ? Number(item) : initial;
      return [key, Math.min(max, Math.max(min, Number.isFinite(value) ? key === "months" ? Math.round(value) : value : initial))];
    }));
  }
  function calculateScenario(input) {
    const resolved = normalizeScenario(input);
    const recovered = resolved.hours * (resolved.share / 100) * (resolved.effectiveness / 100);
    const capacity = recovered * resolved.value;
    return { ...resolved, recovered, capacity, period: capacity * resolved.months, payback: capacity > 0 ? resolved.investment / capacity : null };
  }
  var workTypes = {
    entry: ["Data entry or reporting", "Review data capture, validation, deduplication, and automated reporting."],
    leads: ["Lead management", "Review CRM intake, lead assignment, follow-up, and ownership."],
    approval: ["Approvals", "Map approval stages, notifications, escalations, and the audit trail."],
    finance: ["Finance or administration", "Review invoice processing, reconciliation, controls, and integration."],
    orders: ["Orders or operations", "Review structured order capture, inventory, order status, and fulfillment."],
    other: ["Other", "Map the workflow with the people who do the work before choosing an implementation."]
  };
  var frequencies = { daily: [22, "working day"], weekly: [4.33, "week"], monthly: [1, "month"], irregular: [1, "typical month"] };
  var impacts = ["Time", "Errors", "Delay", "Visibility", "Scalability"];
  var tools = ["Spreadsheets", "Email", "WhatsApp", "CRM", "ERP", "Paper", "Custom tools", "Other"];
  var priorities = ["Save time", "Improve accuracy", "Improve speed", "Improve visibility", "Support higher volume"];
  var timelines = ["Exploring", "Within 3 months", "Within 6 months", "Later"];
  var workflowDefaults = { type: "entry", description: "", frequency: "weekly", count: "10", minutes: "15", people: "1", impacts: [], tools: [], priority: "Save time", timeline: "Exploring", standard: "unsure", access: "unsure", sensitive: "unsure", exceptions: "", source: "", destination: "" };
  function assessWorkflow(input) {
    const type = Object.hasOwn(workTypes, input.type) ? input.type : "other";
    const frequency = Object.hasOwn(frequencies, input.frequency) ? input.frequency : "irregular";
    const [multiplier, unit] = frequencies[frequency];
    const cleanNum = (v, min, max) => v === "" || !["number", "string"].includes(typeof v) || !Number.isFinite(Number(v)) ? null : Math.max(min, Math.min(max, Number(v)));
    const count = cleanNum(input.count, 0, 1e5);
    const minutes = cleanNum(input.minutes, 0, 1e5);
    const people = cleanNum(input.people, 1, 1e4);
    const hours = count === null || minutes === null ? null : count * minutes * multiplier / 60;
    const selectedImpacts = Array.isArray(input.impacts) ? impacts.filter((item) => input.impacts.includes(item)) : [];
    const selectedTools = Array.isArray(input.tools) ? tools.filter((item) => input.tools.includes(item)) : [];
    const flags = [];
    let direction = workTypes[type][1];
    if (selectedTools.includes("CRM") && selectedImpacts.includes("Errors")) {
      direction = "Audit the existing CRM configuration and the quality of records before scoping a replacement.";
    }
    if (input.standard === "no" || hours !== null && hours < 2) {
      direction = "Review and document the process first. Choose a small, repeatable step to evaluate once the process is understood.";
    }
    if (selectedTools.length > 1 && people > 1) flags.push("Review whether an integration or a shared view would reduce handoffs.");
    if (input.sensitive !== "no") flags.push("Confirm data sensitivity, permissions, and security requirements.");
    if (input.access !== "yes") flags.push("Verify integration access before estimating feasibility.");
    if (input.standard !== "yes") flags.push("Capture the normal path and document the exceptions.");
    return {
      version: 1,
      type,
      workflow: workTypes[type][0],
      description: String(input.description ?? "").slice(0, 1200),
      frequency,
      count,
      minutes,
      people,
      unit,
      multiplier,
      hours,
      impacts: selectedImpacts,
      tools: selectedTools,
      priority: priorities.includes(input.priority) ? input.priority : priorities[0],
      timeline: timelines.includes(input.timeline) ? input.timeline : timelines[0],
      standard: ["yes", "no", "unsure"].includes(input.standard) ? input.standard : "unsure",
      access: ["yes", "no", "unsure"].includes(input.access) ? input.access : "unsure",
      sensitive: ["yes", "no", "unsure"].includes(input.sensitive) ? input.sensitive : "unsure",
      exceptions: String(input.exceptions ?? "").slice(0, 600),
      source: String(input.source ?? "").slice(0, 150),
      destination: String(input.destination ?? "").slice(0, 150),
      direction,
      flags,
      confidence: selectedTools.length && input.standard === "yes" && hours !== null ? "Ready for an initial scoping discussion" : "Preliminary. More workflow detail is needed."
    };
  }

  // src/builder.mjs
  var canvas = { width: 1100, height: 850, nodeWidth: 148, nodeHeight: 52 };
  var initialContext = { business: "", stage: "Planning", team: "", objectives: "", systems: "", kpi: "", target: "", notes: "" };
  var blank = () => ({ version: 1, context: { ...initialContext }, nodes: [], edges: [], includeScenario: false, scenario: null });
  var known = (id) => Object.hasOwn(moduleById, id);
  var bound = (value, max) => Math.max(8, Math.min(max, Number.isFinite(Number(value)) ? Number(value) : 8));
  var defaultStages = ["Planning", "Early operations", "Growing", "Established", "Modernizing"];
  function validateState(saved) {
    const state = blank();
    if (saved?.version !== 1) return state;
    for (const key of Object.keys(initialContext)) state.context[key] = String(saved.context?.[key] ?? initialContext[key]).slice(0, 900);
    for (const item of Array.isArray(saved.nodes) ? saved.nodes : []) {
      if (!item || !known(item.id) || state.nodes.some((node) => node.id === item.id)) continue;
      state.nodes.push({ id: item.id, x: bound(item.x, canvas.width - canvas.nodeWidth), y: bound(item.y, canvas.height - canvas.nodeHeight), notes: String(item.notes ?? "").slice(0, 900) });
    }
    for (const pair of Array.isArray(saved.edges) ? saved.edges : []) {
      if (!pair || pair.from === pair.to || !state.nodes.some(({ id }) => id === pair.from) || !state.nodes.some(({ id }) => id === pair.to)) continue;
      if (!state.edges.some((edge) => edge.from === pair.from && edge.to === pair.to)) state.edges.push({ from: pair.from, to: pair.to, status: pair.status === "confirmed" ? "confirmed" : "unverified" });
    }
    state.includeScenario = Boolean(saved.includeScenario);
    state.scenario = state.includeScenario && saved.scenario ? normalizeScenario(saved.scenario) : null;
    return state;
  }
  function dependencies(state) {
    return state.nodes.flatMap((node) => moduleById[node.id].dependencies.map((from) => {
      const present = state.nodes.some(({ id }) => id === from);
      const confirmed = state.edges.some((edge) => edge.from === from && edge.to === node.id);
      return { from, to: node.id, present, confirmed };
    }));
  }
  function openQuestions(state) {
    return [
      ...!state.context.objectives.trim() ? ["What operational objective should this system support?"] : [],
      ...!state.context.systems.trim() ? ["Which existing systems and data sources should be reviewed?"] : [],
      ...dependencies(state).filter(({ confirmed }) => !confirmed).map(({ from, to, present }) => moduleById[to].title + " \xB7 " + (present ? "Confirm the connection from " : "Assess whether the blueprint needs ") + moduleById[from].title + "."),
      ...state.edges.filter(({ status }) => status === "unverified").map(({ from, to }) => "Verify " + moduleById[from].title + " \u2192 " + moduleById[to].title + ".")
    ];
  }
  function exported(state) {
    return { ...state, kind: "sixolab-blueprint", questions: openQuestions(state), assumptions: ["Module scope, delivery ownership, integration access, and feasibility require a scoping review."] };
  }
  function mountBuilder(root) {
    let state = validateState(read("blueprint", null));
    const previous = [], later = [];
    let current = state.nodes[0]?.id ?? "";
    let view = { x: 0, y: 0, scale: 1, auto: true };
    let drag = null, moved = false;
    const query = new URLSearchParams(location.search);
    const incoming = query.get("add");
    const quick = [
      ["business", "Business type", "text"],
      ["team", "Team size", "text"],
      ["objectives", "Business priorities", "textarea"],
      ["systems", "Existing systems", "textarea"],
      ["kpi", "KPI goal", "text"],
      ["target", "Target or baseline", "text"],
      ["notes", "Blueprint notes", "textarea"]
    ];
    root.innerHTML = `<header class="studio-head"><div><h1>Business Builder<span class="accent">.</span></h1><p>Map how your tools work together, then export a brief for your team.</p></div>${button("How to build", "tour")}</header>
    <details class="panel builder-context"><summary>Project goals &amp; saved scenario \xB7 Optional</summary><div class="field-grid">
    ${field("Business stage", `<select name="stage" data-context>${defaultStages.map((stage) => option(stage, stage, state.context.stage)).join("")}</select>`)}
    ${quick.map(([name, title, type]) => field(title, type === "textarea" ? `<textarea name="${name}" maxlength="900" data-context>${escape(state.context[name])}</textarea>` : `<input name="${name}" maxlength="150" value="${escape(state.context[name])}" data-context>`)).join("")}
    </div><div class="tool-links"><label class="choice"><input type="checkbox" data-scenario ${state.includeScenario ? "checked" : ""}> Attach saved scenario</label><a class="text-link" href="${sitePath("/connect/#lab")}">Open Transformation Lab</a></div><p class="hint" data-scenario-note></p></details>
    <div class="builder-layout">
      <aside class="panel builder-catalog"><h3>01 \xB7 Add modules</h3>${field("Search modules", '<input type="search" data-module-search placeholder="Search modules">')}<p class="hint">Choose a tool below or drag it onto the map. A check means it\u2019s already on the map.</p><div class="builder-catalog-list"></div></aside>
      <div class="panel builder-center"><h3>02 \xB7 Arrange your map</h3><p class="hint">Drag modules to move them. Select one to edit inputs. Dashed lines need review.</p><div class="canvas-tools" aria-label="Canvas controls">
        ${button("Zoom in", "zoom-in")}${button("Zoom out", "zoom-out")}${button("Fit to view", "fit")}${button("Undo", "undo")}${button("Redo", "redo")}${button("Reset", "reset")}
        </div>
        <div class="graph-window"><div class="graph-world"><svg class="graph-edges" viewBox="0 0 1100 850" aria-hidden="true"></svg><div class="graph-nodes"></div></div><div class="graph-empty">Choose your first module from step 01.</div></div>
        <div class="graph-roster" aria-label="Selected modules"></div><button type="button" class="button button--secondary mobile-inspect" data-action="inspect" hidden>03 \xB7 Edit inputs &amp; notes</button><div class="status" role="status"></div>
      </div>
      <aside class="panel builder-inspector" aria-label="Module inspector"></aside>
    </div>
    <dialog class="inspector-dialog" aria-labelledby="inspector-dialog-title"><div class="inspector-dialog-head"><h2 id="inspector-dialog-title">Module inspector</h2><button type="button" class="button button--quiet button--small" data-action="close-inspector">Close</button></div><div class="inspector-dialog-body"></div><p class="status inspector-message" role="status"></p></dialog>
    <section class="panel builder-output" aria-labelledby="blueprint-summary"></section>`;
    const graph = $(".graph-window", root);
    const world = $(".graph-world", root);
    const edgeLayer = $(".graph-edges", root);
    const nodeLayer = $(".graph-nodes", root);
    const inspector = $(".builder-inspector", root);
    const inspectorHome = inspector.parentElement;
    const inspectButton = $('[data-action="inspect"]', root);
    const dialog = $(".inspector-dialog", root);
    const compact = matchMedia("(max-width:767px)");
    dialog.addEventListener("close", () => {
      inspectorHome.append(inspector);
      if (compact.matches && !inspectButton.hidden) inspectButton.focus({ preventScroll: true });
    });
    compact.addEventListener("change", () => {
      if (!compact.matches && dialog.open) dialog.close();
    });
    const message = $(".status", root);
    const contextEls = all("[data-context]", root);
    const catalog = $(".builder-catalog-list", root);
    const search = $("[data-module-search]", root);
    function persist() {
      return save("blueprint", exported(state));
    }
    function commit(before = structuredClone(state)) {
      previous.push(before);
      if (previous.length > 60) previous.shift();
      later.length = 0;
    }
    function say(copy) {
      message.textContent = copy;
      if (dialog.open) $(".inspector-message", dialog).textContent = copy;
    }
    function updateTransform() {
      graph.style.touchAction = view.auto ? "pan-y" : "none";
      world.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.scale})`;
    }
    function fit() {
      const pts = state.nodes;
      if (!pts.length) {
        view = { x: 0, y: 0, scale: 1, auto: true };
        updateTransform();
        return;
      }
      const minX = Math.min(...pts.map((node) => node.x)), minY = Math.min(...pts.map((node) => node.y));
      const width = Math.max(...pts.map((node) => node.x)) - minX + canvas.nodeWidth;
      const height = Math.max(...pts.map((node) => node.y)) - minY + canvas.nodeHeight;
      const scale = Math.max(0.24, Math.min(1, (graph.clientWidth - 32) / width, (graph.clientHeight - 32) / height));
      view = { x: (graph.clientWidth - width * scale) / 2 - minX * scale, y: (graph.clientHeight - height * scale) / 2 - minY * scale, scale, auto: true };
      updateTransform();
    }
    function zoom(multiplier) {
      const scale = Math.max(0.24, Math.min(2.5, view.scale * multiplier));
      view.x = graph.clientWidth / 2 - (graph.clientWidth / 2 - view.x) * scale / view.scale;
      view.y = graph.clientHeight / 2 - (graph.clientHeight / 2 - view.y) * scale / view.scale;
      view.scale = scale;
      view.auto = false;
      updateTransform();
    }
    function suggested() {
      return dependencies(state).filter(({ present, confirmed }) => present && !confirmed);
    }
    function renderEdges() {
      const paths = [...suggested().map((entry) => ({ ...entry, className: "suggested" })), ...state.edges.map((entry) => ({ ...entry, className: entry.status === "confirmed" ? "confirmed" : "suggested" }))];
      edgeLayer.innerHTML = '<defs><marker id="graph-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M1 1 7 4 1 7" stroke="#ff915e"/></marker></defs>' + paths.map(({ from, to, className }) => {
        const a = state.nodes.find((node) => node.id === from), b = state.nodes.find((node) => node.id === to);
        const x = a.x + (a.x < b.x ? canvas.nodeWidth : 0), y = a.y + canvas.nodeHeight / 2;
        const target = b.x + (a.x < b.x ? 0 : canvas.nodeWidth), endY = b.y + canvas.nodeHeight / 2;
        const bend = Math.max(25, Math.abs(target - x) * 0.45) * (a.x < b.x ? 1 : -1);
        return `<path class="${className}" d="M${x} ${y}C${x + bend} ${y} ${target - bend} ${endY} ${target} ${endY}" marker-end="url(#graph-arrow)"/>`;
      }).join("");
    }
    function renderGraph() {
      nodeLayer.innerHTML = state.nodes.map(({ id, x, y }) => `<button type="button" class="graph-node" data-node="${id}" aria-pressed="${current === id}" style="left:${x}px;top:${y}px"><i></i>${moduleById[id].title}</button>`).join("");
      $(".graph-empty", root).hidden = state.nodes.length > 0;
      $(".graph-roster", root).innerHTML = state.nodes.map(({ id }) => `<button type="button" class="pill" data-roster="${id}" aria-pressed="${current === id}">${moduleById[id].title}</button>`).join("");
      renderEdges();
      if (view.auto) fit();
      else updateTransform();
    }
    function renderCatalog() {
      const term = search.value.trim().toLowerCase();
      const matches = moduleList.filter(({ title, category }) => [title, category].some((text) => text.toLowerCase().includes(term)));
      catalog.innerHTML = matches.length ? matches.map(({ id, title }) => {
        const added = state.nodes.some((node) => node.id === id);
        return `<button type="button" class="builder-item" data-add="${id}" draggable="${!added}">${title}<span aria-hidden="true">${added ? "\u2713" : "+"}</span></button>`;
      }).join("") : "<p>No matching modules.</p>";
    }
    function renderInspector() {
      const node = state.nodes.find(({ id }) => id === current);
      inspectButton.hidden = !node;
      if (!node && dialog.open) dialog.close();
      if (!node) {
        inspector.innerHTML = "<h3>03 \xB7 Connect inputs</h3><p>Select a module to inspect its inputs and connections.</p>";
        return;
      }
      const entry = moduleById[node.id];
      const deps = dependencies(state).filter(({ to }) => to === node.id);
      const stateLabel = deps.some(({ present }) => !present) ? "Missing input" : node.notes ? "Configured" : "Selected";
      const edgeOptions = state.nodes.filter(({ id }) => id !== node.id && !state.edges.some(({ from, to }) => from === id && to === current));
      const links = state.edges.filter(({ to }) => to === current);
      inspector.innerHTML = `<h3>03 \xB7 Connect inputs</h3><span class="node-type">${stateLabel} \xB7 ${entry.category}</span><h3>${entry.title}</h3>
      <details><summary>What this module does</summary><dl><div><dt>Problem</dt><dd>${entry.problem}</dd></div><div><dt>Possible scope</dt><dd>${entry.examples}</dd></div><div><dt>Inputs</dt><dd>${entry.inputs}</dd></div><div><dt>Integrations to verify</dt><dd>${entry.integrations}</dd></div><div><dt>KPI</dt><dd>${entry.kpi}</dd></div></dl></details>
      ${deps.filter(({ confirmed }) => !confirmed).map(({ from, present }) => `<div class="tool-note">${moduleById[from].title} \u2192 ${entry.title}<br>${present ? "Suggested connection" : "Input to evaluate"} ${!present ? button("Add dependency", "dep-" + from) : button("Confirm", "confirm-" + from)}</div>`).join("")}
      ${edgeOptions.length ? field("Connect an input", `<select data-edge-from>${option("", "Choose a source")}${edgeOptions.map(({ id }) => option(id, moduleById[id].title)).join("")}</select>`) + button("Add connection", "edge") : ""}
      ${links.map(({ from, status }) => `<div class="tool-note">${moduleById[from].title} \u2192 ${entry.title}<br>${status === "confirmed" ? "Confirmed" : "Unverified connection"} ${button("Remove connection", "unlink-" + from)}</div>`).join("")}
      ${field("Module notes", `<textarea data-node-notes maxlength="900">${escape(node.notes)}</textarea>`)}
      <div class="tool-links">${link("View Capability", "/capabilities/" + node.id + "/")}${button("Remove module", "remove")}</div>`;
    }
    function renderOutput() {
      const summary = $(".builder-output", root);
      const questions = openQuestions(state);
      const scenario = state.includeScenario && state.scenario ? calculateScenario(state.scenario) : null;
      summary.innerHTML = `<h2 id="blueprint-summary">04 \xB7 Review your blueprint</h2><p>Business stage \xB7 ${escape(state.context.stage)}</p>
      <p>${state.nodes.length} selected ${state.nodes.length === 1 ? "module" : "modules"} \xB7 ${state.edges.length} ${state.edges.length === 1 ? "connection" : "connections"}.</p>
      ${Object.entries(state.context).filter(([key, value]) => value.trim() && key !== "stage").map(([key, value]) => `<p><strong>${{ business: "Business", team: "Team size", objectives: "Priorities", systems: "Existing systems", kpi: "KPI goal", target: "KPI target", notes: "Notes" }[key]}</strong> ${escape(value)}</p>`).join("")}
      ${state.nodes.length ? "<h3>Modules</h3><ul>" + state.nodes.map(({ id, notes }) => "<li>" + moduleById[id].title + (notes ? " \xB7 " + escape(notes) : "") + "</li>").join("") + "</ul>" : ""}
      ${state.edges.length ? "<h3>Connections</h3><ul>" + state.edges.map(({ from, to, status }) => "<li>" + moduleById[from].title + " \u2192 " + moduleById[to].title + " \xB7 " + status + "</li>").join("") + "</ul>" : ""}
      ${scenario ? `<p>Attached illustrative scenario \xB7 ${number(scenario.recovered)} monthly hours recovered over a ${scenario.months}-month horizon.</p>` : ""}
      ${questions.length ? "<h3>Open questions</h3><ul>" + questions.map((question) => "<li>" + escape(question) + "</li>").join("") + "</ul>" : ""}
      <p class="fine-print">Scope, integrations, and feasibility are reviewed with a person before quotation.</p>
      <div class="tool-links">${button("Export Blueprint", "export")}${button("Print Summary", "print")}${link("Request a Scope Discussion", "/connect/?attach=blueprint", "primary")}</div>`;
    }
    function render() {
      for (const control of all('[data-action^="zoom"],[data-action="fit"]', root)) control.disabled = !state.nodes.length;
      $("[data-scenario]", root).disabled = !state.includeScenario && !read("scenario", null);
      if (!state.nodes.some(({ id }) => id === current)) current = state.nodes[0]?.id ?? "";
      renderCatalog();
      renderGraph();
      renderInspector();
      renderOutput();
      for (const control of contextEls) if (document.activeElement !== control) control.value = state.context[control.name];
      $("[data-scenario]", root).checked = state.includeScenario;
      $("[data-scenario-note]", root).textContent = state.includeScenario && state.scenario ? "Simulator assumptions attached to this blueprint." : "Save a scenario in the Transformation Lab to attach it here.";
      $('[data-action="undo"]', root).disabled = !previous.length;
      $('[data-action="redo"]', root).disabled = !later.length;
    }
    function sync() {
      if (!persist()) say("Local storage is unavailable. Export a copy to keep your work.");
    }
    function add(id, point = null, keepSelection = false) {
      if (!known(id)) return;
      if (!keepSelection) current = id;
      if (!point) view.auto = true;
      if (!state.nodes.some((node) => node.id === id)) {
        commit();
        const cells = Array.from({ length: 27 }, (_, i) => [28 + i % 3 * 175, 38 + Math.floor(i / 3) * 83]);
        const [x, y] = cells.find(([a, b]) => !state.nodes.some((node) => Math.abs(node.x - a) < canvas.nodeWidth && Math.abs(node.y - b) < canvas.nodeHeight)) ?? [28, 38];
        if (point) {
          point.x = bound(point.x, canvas.width - canvas.nodeWidth);
          point.y = bound(point.y, canvas.height - canvas.nodeHeight);
          if (state.nodes.some((node) => Math.abs(node.x - point.x) < canvas.nodeWidth && Math.abs(node.y - point.y) < canvas.nodeHeight)) point = null;
        }
        state.nodes.push({ id, x: bound(point?.x ?? x, canvas.width - canvas.nodeWidth), y: bound(point?.y ?? y, canvas.height - canvas.nodeHeight), notes: "" });
        view.auto = !point;
        say(moduleById[id].title + " added.");
        sync();
      }
      render();
    }
    function connect(from) {
      if (!known(from) || !known(current) || !state.nodes.some((node) => node.id === from)) {
        say("Choose a source module to connect.");
        return;
      }
      if (from === current || moduleById[from].dependencies.includes(current) || state.edges.some((edge) => edge.from === current && edge.to === from)) {
        say("This direction conflicts with an existing connection or prerequisite. Review which module provides the input.");
        return;
      }
      if (state.edges.some((edge) => edge.from === from && edge.to === current)) return;
      commit();
      const status = moduleById[current].dependencies.includes(from) ? "confirmed" : "unverified";
      state.edges.push({ from, to: current, status });
      say(status === "confirmed" ? "Suggested connection confirmed." : "Unverified connection added.");
      sync();
      render();
    }
    search.addEventListener("input", renderCatalog);
    root.addEventListener("click", (event) => {
      const clickedModule = event.target.closest("[data-add]");
      const clickedNode = event.target.closest("[data-node], [data-roster]");
      const action = event.target.closest("[data-action]")?.dataset.action;
      if (clickedModule) {
        add(clickedModule.dataset.add);
        $(`[data-add="${clickedModule.dataset.add}"]`, root)?.focus({ preventScroll: true });
        if (compact.matches) graph.scrollIntoView({ block: "center" });
      }
      if (clickedNode && !moved) {
        if (clickedNode.dataset.roster) view.auto = true;
        current = clickedNode.dataset.node || clickedNode.dataset.roster;
        renderGraph();
        renderInspector();
        const selector = clickedNode.dataset.node ? "data-node" : "data-roster";
        $(`[${selector}="${current}"]`, root)?.focus({ preventScroll: true });
      }
      if (action === "tour") startTour();
      if (action === "inspect" && compact.matches) {
        $(".inspector-dialog-body", dialog).append(inspector);
        $(".inspector-message", dialog).textContent = "";
        dialog.showModal();
      }
      if (action === "close-inspector") dialog.close();
      if (action === "zoom-in" || action === "zoom-out") zoom(action === "zoom-in" ? 1.25 : 0.8);
      if (action === "fit") fit();
      if (action === "export") download("sixolab-blueprint.json", exported(state));
      if (action === "print") print();
      if (action === "edge") connect($("[data-edge-from]", root).value);
      if (action?.startsWith("dep-")) add(action.slice(4), null, true);
      if (action?.startsWith("confirm-")) connect(action.slice(8));
      if (action?.startsWith("unlink-")) {
        const id = action.slice(7);
        commit();
        state.edges = state.edges.filter(({ from, to }) => from !== id || to !== current);
        say("Connection removed.");
        sync();
        render();
      }
      if (action === "remove") {
        commit();
        state.nodes = state.nodes.filter(({ id }) => id !== current);
        state.edges = state.edges.filter(({ from, to }) => from !== current && to !== current);
        say("Module removed.");
        sync();
        render();
      }
      if (action === "reset" && confirm("Reset all modules, connections, and business context? You can undo this action.")) {
        commit();
        state = blank();
        current = "";
        say("Blueprint reset.");
        sync();
        render();
      }
      if (action === "undo" && previous.length) {
        later.push(structuredClone(state));
        state = previous.pop();
        view.auto = true;
        say("Change undone.");
        sync();
        render();
      }
      if (action === "redo" && later.length) {
        previous.push(structuredClone(state));
        state = later.pop();
        view.auto = true;
        say("Change restored.");
        sync();
        render();
      }
    });
    root.addEventListener("change", (event) => {
      const input = event.target;
      if (input.hasAttribute("data-context") && state.context[input.name] !== input.value) {
        commit();
        state.context[input.name] = input.value;
      } else if (input.hasAttribute("data-node-notes")) {
        const node = state.nodes.find(({ id }) => id === current);
        if (!node || node.notes === input.value) return;
        commit();
        node.notes = input.value;
      } else if (input.hasAttribute("data-scenario")) {
        const scenario = read("scenario", null);
        if (input.checked && !scenario) {
          input.checked = false;
          return;
        }
        commit();
        state.includeScenario = input.checked;
        state.scenario = input.checked ? normalizeScenario(scenario) : null;
      } else return;
      sync();
      renderOutput();
      $('[data-action="undo"]', root).disabled = !previous.length;
      $('[data-action="redo"]', root).disabled = !later.length;
      $("[data-scenario-note]", root).textContent = state.includeScenario ? "Simulator assumptions attached to this blueprint." : "Save a scenario in the Transformation Lab to attach it here.";
    });
    catalog.addEventListener("dragstart", (event) => {
      const id = event.target.closest("[data-add]")?.dataset.add;
      if (id) event.dataTransfer.setData("text/plain", id);
    });
    graph.addEventListener("dragover", (event) => event.preventDefault());
    graph.addEventListener("drop", (event) => {
      event.preventDefault();
      const rect = graph.getBoundingClientRect();
      add(event.dataTransfer.getData("text/plain"), {
        x: (event.clientX - rect.left - view.x) / view.scale - canvas.nodeWidth / 2,
        y: (event.clientY - rect.top - view.y) / view.scale - canvas.nodeHeight / 2
      });
    });
    graph.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      const target = event.target.closest("[data-node]");
      if (!target && event.pointerType === "touch" && view.auto) return;
      const node = target ? state.nodes.find(({ id }) => id === target.dataset.node) : null;
      drag = { id: event.pointerId, target, node, firstX: event.clientX, firstY: event.clientY, x: node?.x ?? view.x, y: node?.y ?? view.y, before: null };
      moved = false;
    });
    graph.addEventListener("pointermove", (event) => {
      if (!drag || drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.firstX, dy = event.clientY - drag.firstY;
      if (!moved && Math.hypot(dx, dy) < 5) return;
      if (!moved) {
        moved = true;
        graph.setPointerCapture(event.pointerId);
        graph.classList.add("is-panning");
        if (drag.node) drag.before = structuredClone(state);
      }
      view.auto = false;
      if (drag.node) {
        drag.node.x = bound(drag.x + dx / view.scale, canvas.width - canvas.nodeWidth);
        drag.node.y = bound(drag.y + dy / view.scale, canvas.height - canvas.nodeHeight);
        drag.target.style.left = drag.node.x + "px";
        drag.target.style.top = drag.node.y + "px";
        renderEdges();
      } else {
        view.x = drag.x + dx;
        view.y = drag.y + dy;
        updateTransform();
      }
    });
    function finishDrag() {
      if (!drag) return;
      if (drag.before && state.nodes.some((other) => other !== drag.node && Math.abs(other.x - drag.node.x) < canvas.nodeWidth && Math.abs(other.y - drag.node.y) < canvas.nodeHeight)) {
        Object.assign(drag.node, { x: drag.x, y: drag.y });
        drag.before = null;
        say("Modules need separate spaces. Try a clear spot.");
        renderGraph();
      }
      if (drag.before) {
        commit(drag.before);
        sync();
        $('[data-action="undo"]', root).disabled = false;
        $('[data-action="redo"]', root).disabled = true;
      }
      drag = null;
      graph.classList.remove("is-panning");
      setTimeout(() => {
        moved = false;
      }, 0);
    }
    graph.addEventListener("pointerup", finishDrag);
    graph.addEventListener("pointercancel", finishDrag);
    graph.addEventListener("pointerleave", () => {
      if (!moved) finishDrag();
    });
    new ResizeObserver(() => {
      if (view.auto) fit();
    }).observe(graph);
    const steps2 = [
      ["Project goals", "Set the context", "Open Project goals to add priorities, a target and existing tools. You can attach a scenario saved in the Transformation Lab. These details appear in your brief."],
      ["\uFF0B Module   \u2192   \u2713 Added", "Choose a module", "Search by tool or category. Tap a result or drag it onto the map. Choose a second module to see how they can work together."],
      ["Zoom in   \xB7   Fit to view", "Arrange your map", "Drag modules to move them. Zoom in and drag the background to pan. Fit to view brings everything back. Undo and Redo also cover moves and resets."],
      ["Input   \u21E2   Module   \u2192   Confirm", "Connect your tools", "Select the module that receives the input. On a phone, tap Edit inputs & notes. Add any missing dependency, then confirm the dashed suggestion to make it solid. Custom connections stay dashed for review."],
      ["Notes   \u2192   Summary   \u2192   Export", "Review and share", "Add module notes and review open questions in step 04. Changes save on this device when storage is available. Export a JSON copy, print your summary or bring it to a scope discussion."]
    ];
    const guide = document.createElement("dialog");
    guide.className = "tour panel";
    guide.setAttribute("aria-labelledby", "tour-title");
    root.append(guide);
    let step;
    function showStep() {
      const [example, title, copy] = steps2[step];
      guide.dataset.step = step;
      guide.innerHTML = `<small>BUILDER GUIDE / 0${step + 1} OF 0${steps2.length}</small>
      <div class="example"><span>${example}</span></div><h2 id="tour-title" tabindex="-1">${title}</h2><p>${copy}</p>
      <nav>${button("Skip", "skip")}${step ? button("Back", "back") : ""}${button(step === steps2.length - 1 ? "Start building" : "Next", "next")}</nav>`;
      if (!guide.open) guide.showModal();
      $("h2", guide).focus();
      guide.scrollTop = 0;
    }
    function startTour() {
      step = 0;
      showStep();
    }
    guide.onclick = (event) => {
      const action = event.target.closest("button")?.dataset.action;
      if (!action) return;
      if (action === "skip" || action === "next" && step === steps2.length - 1) return guide.close();
      step += action === "back" ? -1 : 1;
      showStep();
    };
    guide.onclose = () => save("builder-guide-v1", true);
    render();
    if (!read("builder-guide-v1", false)) startTour();
    if (known(incoming)) {
      add(incoming);
      if (location.protocol === "file:") return;
      const currentUrl = new URL(location.href);
      currentUrl.searchParams.delete("add");
      history.replaceState(history.state, "", currentUrl);
    }
  }

  // src/catalog-ui.mjs
  function mountCatalog(root) {
    const categories = ["", ...new Set(moduleList.map((item) => item.category))];
    root.innerHTML = `<div class="directory"><div>
    ${field("Search capabilities", '<input type="search" name="query" placeholder="Try automation or analytics">')}
    <div class="category-list" role="group" aria-label="Categories">${categories.map((name, i) => `<button type="button" data-category="${i}" aria-pressed="${!i}">${escape(name || "All categories")}</button>`).join("")}</div>
    </div><div><p class="hint" role="status"></p><div class="results"></div></div></div>`;
    const query = $('[name="query"]', root);
    let category = "";
    function render() {
      const term = query.value.trim().toLowerCase();
      const matches = moduleList.filter((item) => (!category || category === item.category) && [item.title, item.problem, item.category, item.examples].some((text) => text.toLowerCase().includes(term)));
      $(".hint", root).textContent = matches.length + (matches.length === 1 ? " capability" : " capabilities");
      $(".results", root).innerHTML = matches.map((item) => `<article><small>${escape(item.category)}</small><h2>${escape(item.title)}</h2><p>${escape(item.outcome)}</p>${link("View capability", "/capabilities/" + item.id + "/")}</article>`).join("") || "<p>Try another category or clear your search.</p>";
    }
    query.addEventListener("input", render);
    all("[data-category]", root).forEach((button2) => button2.onclick = () => {
      category = categories[button2.dataset.category];
      all("[data-category]", root).forEach((item) => item.setAttribute("aria-pressed", String(item === button2)));
      render();
    });
    render();
  }
  function mountEcosystem(root) {
    const types2 = [...new Set(relationships.map((node) => node.type))];
    let filter = "", selected = 0;
    root.innerHTML = `<div class="pills" role="group" aria-label="Relationship type"><button type="button" class="pill" data-filter="" aria-pressed="true">All relationships</button>${types2.map((type) => `<button type="button" class="pill" data-filter="${escape(type)}" aria-pressed="false">${escape(type)}</button>`).join("")}</div>
    <div class="ecosystem-layout"><div class="panel"><div class="verse-root">SIXOLAB</div><div class="verse-nodes"></div></div><div class="panel verse-detail" aria-live="polite"></div></div>`;
    const nodes = $(".verse-nodes", root);
    const detail = $(".verse-detail", root);
    function render() {
      const active = relationships[selected];
      all("[data-filter]", root).forEach((control) => control.setAttribute("aria-pressed", String(control.dataset.filter === filter)));
      nodes.innerHTML = relationships.map(({ name, type }, i) => !filter || type === filter ? `<button type="button" class="pill" data-node="${i}" aria-pressed="${i === selected}"><strong>${name}</strong><span>${type}</span></button>` : "").join("");
      detail.innerHTML = `<span class="node-type">${active.type}</span><h2>${active.name}</h2><p>${active.copy}</p>${active.href ? '<div class="tool-links">' + link("View Case Study", active.href) + "</div>" : ""}`;
    }
    root.addEventListener("click", (event) => {
      const filterButton = event.target.closest("[data-filter]");
      const nodeButton = event.target.closest("[data-node]");
      if (filterButton) {
        filter = filterButton.dataset.filter;
        selected = filter ? relationships.findIndex((node) => node.type === filter) : 0;
        render();
      }
      if (nodeButton) {
        selected = Number(nodeButton.dataset.node);
        render();
        $(`[data-node="${selected}"]`, root)?.focus({ preventScroll: true });
      }
    });
    render();
  }

  // src/discovery.mjs
  var steps = ["Workflow", "Process", "Impact", "Tools", "Priorities", "Assessment"];
  var frequencyLabels = { daily: "Daily", weekly: "Weekly", monthly: "Monthly", irregular: "Irregular" };
  function mountDiscovery(root) {
    const data = { ...workflowDefaults, ...read("workflow-draft", {}) };
    const savedStep = read("workflow-step", 0);
    let step = Number.isInteger(savedStep) && savedStep >= 0 && savedStep < steps.length ? savedStep : 0;
    let finished = step === steps.length - 1;
    const select = (name, label, options) => field(label, `<select name="${name}">${options.map(([value, title]) => option(value, title, data[name])).join("")}</select>`);
    const textarea = (name, label, limit) => field(label, `<textarea name="${name}" maxlength="${limit}">${escape(data[name])}</textarea>`);
    const text = (name, label) => field(label, `<input type="text" name="${name}" maxlength="150" value="${escape(data[name])}">`);
    const num = (name, label, min, required = true) => field(label, `<input type="number" inputmode="decimal" name="${name}" min="${min}" max="${name === "people" ? 1e4 : 1e5}" step="${name === "minutes" ? "any" : 1}" ${required ? "required" : ""} value="${escape(data[name])}">`);
    function result() {
      const result2 = assessWorkflow(data);
      return `<div class="assessment-output">
      <p>${escape(result2.workflow)} \xB7 ${escape(result2.priority)} \xB7 ${escape(result2.timeline)}</p>
      ${result2.description ? `<p>${escape(result2.description)}</p>` : ""}
      <p class="tool-note"><strong>${result2.hours === null ? "Monthly workload unavailable" : number(result2.hours, 2) + " staff-hours per month"}</strong><br>
      ${result2.hours === null ? "Add a typical monthly volume to estimate workload." : `Based on ${number(result2.count)} occurrences per ${result2.unit} \xD7 ${number(result2.minutes)} staff-minutes across the team \xF7 60${result2.multiplier === 1 ? "." : " \xD7 " + result2.multiplier + " periods per month."}`}</p>
      ${result2.tools.length ? "<p>Current tools \xB7 " + result2.tools.map(escape).join(", ") + "</p>" : ""}
      ${result2.impacts.length ? "<p>Reported friction \xB7 " + result2.impacts.map(escape).join(", ") + "</p>" : ""}
      <h3>Where to start</h3><p>${escape(result2.direction)}</p>
      <h3>What to verify</h3><ul>${(result2.flags.length ? result2.flags : ["Review the baseline and validate access with the people doing the work."]).map((flag) => "<li>" + escape(flag) + "</li>").join("")}</ul>
      <p>${escape(result2.confidence)}</p>
      <p class="fine-print">Use this estimate to guide a scoping discussion.</p>
      <div class="tool-links">${link("Discuss This Assessment", "/connect/?attach=assessment", "primary")}<button type="button" class="button button--quiet" data-export>Export Assessment</button></div>
    </div>`;
    }
    function content() {
      if (step === 0) return select("type", "What kind of workflow is it?", Object.entries(workTypes).map(([key, value]) => [key, value[0]])) + textarea("description", "Describe the workflow (optional)", 1200);
      if (step === 1) return select("frequency", "How often does it happen?", Object.entries(frequencyLabels)) + `<div class="field-grid" data-volume>${volume()}</div><p class="hint">Use the total staff time per occurrence. If two people each spend five minutes, enter ten minutes.</p>`;
      if (step === 2) {
        const { hours } = assessWorkflow(data);
        return choices("Where do you see friction?", "impacts", impacts, data.impacts) + '<p class="tool-note">' + (hours === null ? "No typical monthly volume was entered." : "Estimated workload \xB7 " + number(hours, 2) + " staff-hours per month.") + "</p>";
      }
      if (step === 3) return choices("Which tools are involved?", "tools", tools, data.tools) + '<div class="field-grid">' + text("source", "Where does the input come from?") + text("destination", "Where does the output go?") + "</div>" + select("access", "Can the tools exchange data?", [["unsure", "Unsure"], ["yes", "Access is available"], ["no", "Access is limited"]]);
      if (step === 4) {
        const entries2 = (values) => values.map((title) => [title, title]);
        const yesNo = [["unsure", "Unsure"], ["yes", "Yes"], ["no", "No"]];
        return '<div class="field-grid">' + select("priority", "What matters most?", entries2(priorities)) + select("timeline", "When do you want to act?", entries2(timelines)) + select("standard", "Does it follow consistent steps?", yesNo) + select("sensitive", "Does it include sensitive information?", yesNo) + "</div>" + textarea("exceptions", "Exceptions or approval rules (optional)", 600);
      }
      return result();
    }
    function volume() {
      const unit = frequencies[data.frequency]?.[1] ?? "month";
      const irregular = data.frequency === "irregular";
      return num("count", irregular ? "Occurrences in a typical month (optional)" : "Occurrences per " + unit, 0, !irregular) + num("minutes", "Total staff-minutes per occurrence", 0) + num("people", "People involved", 1);
    }
    function collect(form) {
      const fd = new FormData(form);
      for (const [key, value] of fd) if (key !== "impacts" && key !== "tools") data[key] = value;
      if (step === 2) data.impacts = fd.getAll("impacts");
      if (step === 3) data.tools = fd.getAll("tools");
      save("workflow-draft", data);
    }
    function render(focus = false) {
      save("workflow-step", step);
      root.innerHTML = `<section class="panel wizard" aria-labelledby="wizard-heading">
      <div class="panel-head"><span class="node-type">Step ${step + 1} of ${steps.length}</span><span class="node-type">${steps[step]}</span></div>
      <progress class="wizard-progress" aria-label="Assessment progress" value="${step + 1}" max="${steps.length}"></progress>
      <h2 id="wizard-heading" tabindex="-1">${steps[step] === "Assessment" ? "Your workflow assessment" : steps[step]}</h2>
      <form class="tool-form">${content()}<div class="wizard-nav"><button type="button" class="button button--quiet" data-back ${step ? "" : "disabled"}>Back</button>
      ${step === 5 ? '<button type="button" class="button button--secondary" data-restart>Start over</button>' : `<button type="submit" class="button button--primary">${step === 4 ? "View Assessment" : "Continue"}</button>`}</div></form>
    </section>`;
      if (focus) {
        $("#wizard-heading", root).focus({ preventScroll: true });
        root.scrollIntoView({ block: "nearest" });
      }
    }
    root.addEventListener("submit", (event) => {
      event.preventDefault();
      if (step === 5) return;
      collect(event.target);
      step++;
      if (step === 5) {
        finished = true;
        save("assessment", assessWorkflow(data));
      }
      render(true);
    });
    root.addEventListener("change", (event) => {
      if (step >= 5) return;
      const form = event.target.form;
      const previousFrequency = data.frequency;
      collect(form);
      if (step === 1 && event.target.name === "frequency") {
        if (previousFrequency !== data.frequency) data.count = "";
        $("[data-volume]", root).innerHTML = volume();
        save("workflow-draft", data);
      }
    });
    root.addEventListener("click", (event) => {
      if (event.target.closest("[data-back]") && step > 0) {
        if (step < 5) collect($("form", root));
        step--;
        render(true);
      }
      if (event.target.closest("[data-export]") && finished) download("sixolab-workflow-assessment.json", assessWorkflow(data));
      if (event.target.closest("[data-restart]")) {
        Object.assign(data, structuredClone(workflowDefaults));
        save("workflow-draft", data);
        step = 0;
        finished = false;
        render(true);
      }
    });
    render();
  }

  // src/inquiry.mjs
  var types = [["project", "Business project"], ["workflow", "Workflow assessment"], ["founder", "Founder conversation"], ["partnership", "Partnership"]];
  var names = { blueprint: "Business blueprint", assessment: "Workflow assessment", scenario: "Capacity scenario", module: "Capability" };
  function mountInquiry(root) {
    const params = new URLSearchParams(location.search);
    const available = { blueprint: read("blueprint", null), scenario: read("scenario", null), assessment: read("assessment", null) };
    if (Object.hasOwn(moduleById, params.get("module"))) available.module = { id: params.get("module") };
    const attached = new Set(params.getAll("attach").filter((key) => Object.hasOwn(available, key) && available[key]));
    if (available.module) attached.add("module");
    const descriptions = {
      blueprint: () => number(available.blueprint.nodes?.length ?? 0, 0) + " modules selected",
      scenario: () => number(calculateScenario(available.scenario).recovered) + " hours recovered per month in the illustrative model",
      assessment: () => available.assessment.workflow,
      module: () => moduleById[available.module.id].title
    };
    const attachmentText = (key) => names[key] + " \xB7 " + descriptions[key]();
    const attachmentChoice = (key, checked) => `<label class="choice"><input type="checkbox" name="attachment" value="${key}" ${checked ? "checked" : ""}> <span>${escape(attachmentText(key))}</span></label>`;
    root.innerHTML = `<section class="panel" aria-labelledby="inquiry-heading"><h2 class="sr-only" id="inquiry-heading" tabindex="-1">Your inquiry</h2>
  <form class="tool-form">
    ${field("Conversation type", `<select name="type">${types.map(([id, title]) => option(id, title, params.get("type") || (attached.has("assessment") ? "workflow" : "project"))).join("")}</select>`)}
    <div class="field-grid">
      ${field("Full name", '<input name="name" autocomplete="name" maxlength="100" required>')}
      ${field("Work email", '<input type="email" name="email" autocomplete="email" maxlength="180" required>')}
      ${field("Organization", '<input name="organization" autocomplete="organization" maxlength="120" required>')}
      ${field("Role (optional)", '<input name="role" autocomplete="organization-title" maxlength="100">')}
    </div>
    ${field("What are you working on?", '<textarea name="message" maxlength="3000" required></textarea>')}
    <div class="inquiry-context"><p>Include any context you want SIXOLAB to review.</p>
      <div data-inquiry-attachments>${Object.entries(available).filter(([, value]) => value).map(([key]) => attachmentChoice(key, attached.has(key))).join("") || '<p class="hint">Build a blueprint, complete an assessment, or explore a scenario to attach it here.</p>'}</div>
    </div>
    <label class="choice"><input type="checkbox" name="consent" required> I agree to be contacted about this inquiry and to share the context I selected.</label>
    <p class="fine-print">See the <a class="text-link" href="${sitePath("/privacy/")}">privacy notice</a> for how your information is handled.</p>
    <div hidden><label>Leave this field empty <input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
    <div class="tool-links"><button type="submit" class="button button--primary">Send Inquiry</button>${button("Download Draft", "download")}</div>
    <p class="status" role="status"></p>
  </form></section>`;
    const form = $("form", root);
    const submit = $('[type="submit"]', root);
    const status = $(".status", root);
    const attachments = $("[data-inquiry-attachments]", form);
    root.addEventListener("sixolab:scenario", (event) => {
      const { scenario, attach } = event.detail;
      available.scenario = scenario;
      const checkbox = $('[value="scenario"]', attachments);
      if (checkbox) {
        $("span", checkbox.closest("label")).textContent = attachmentText("scenario");
        if (attach) checkbox.checked = true;
      } else {
        $(".hint", attachments)?.remove();
        attachments.insertAdjacentHTML("beforeend", attachmentChoice("scenario", attach));
      }
      if (attach) {
        event.preventDefault();
        if (location.hash !== "#inquiry") history.pushState(history.state, "", "#inquiry");
        root.closest("#inquiry")?.scrollIntoView();
        $("#inquiry-heading", root).focus({ preventScroll: true });
      }
    });
    let attempt = { serialized: "", id: "" };
    function payload() {
      const fd = new FormData(form);
      const values = Object.fromEntries(fd);
      delete values.attachment;
      return { ...values, consent: fd.has("consent"), consentVersion: CONSENT_VERSION, source: document.documentElement.dataset.route, context: Object.fromEntries(fd.getAll("attachment").filter((key) => Object.hasOwn(available, key)).map((key) => [key, available[key]])) };
    }
    form.addEventListener("click", (event) => {
      if (event.target.closest('[data-action="download"]')) download("sixolab-inquiry-draft.json", payload());
    });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      submit.disabled = true;
      status.textContent = "Sending inquiry\u2026";
      try {
        const dataToSend = payload();
        const serialized = JSON.stringify(dataToSend);
        if (serialized !== attempt.serialized) attempt = { serialized, id: globalThis.crypto?.randomUUID?.() || "" };
        if (!(await loadConfig()).serverAvailable) throw new Error("Online submission is unavailable. Download your draft or contact SIXOLAB on LinkedIn.");
        const response = await fetch(sitePath("/api/discovery/leads"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...dataToSend, requestId: attempt.id }) });
        const data = await response.json().catch(() => null);
        if (!response.ok || !data?.reference) throw new Error(data?.error || "Online submission is unavailable. Download your draft or contact SIXOLAB on LinkedIn.");
        status.textContent = "Inquiry received. Reference " + data.reference + ".";
        form.reset();
        attempt = { serialized: "", id: "" };
      } catch (error) {
        status.textContent = error.message === "Failed to fetch" ? "Online submission is unavailable. Download your draft or contact SIXOLAB on LinkedIn." : error.message;
      } finally {
        submit.disabled = false;
      }
    });
  }

  // src/lab.mjs
  var kpis = {
    efficiency: { title: "Efficiency", inputs: ["Staff-hours", "Completed tasks"], unit: "hours per task", formula: "Total staff-hours \xF7 completed tasks", base: [120, 100], scenario: [81, 100], calc: (a, b) => b ? a / b : null },
    conversion: { title: "Conversion", inputs: ["New customers", "Qualified leads"], unit: "%", formula: "New customers \xF7 qualified leads \xD7 100", base: [12, 150], scenario: [16, 150], calc: (a, b) => b && a <= b ? a / b * 100 : null },
    accuracy: { title: "Error rate", inputs: ["Incorrect transactions", "All transactions"], unit: "%", formula: "Incorrect transactions \xF7 all transactions \xD7 100", base: [14, 250], scenario: [9, 250], calc: (a, b) => b && a <= b ? a / b * 100 : null },
    speed: { title: "Cycle time", inputs: ["Start hour", "Completion hour"], unit: "hours", formula: "Completion time \u2212 start time, expressed in hours", base: [0, 36], scenario: [0, 24], calc: (a, b) => b >= a ? b - a : null }
  };
  function readShared() {
    const param = new URLSearchParams(location.search).get("scenario");
    if (!param) return null;
    try {
      return JSON.parse(param);
    } catch {
      return null;
    }
  }
  function plot(result) {
    const { months, period } = result;
    const scale = Math.max(period, 1);
    const y = (v) => 154 - 122 * v / scale;
    const x = (m) => 91 + 477 * m / months;
    const yTicks = [0, 0.5, 1];
    const tickValue = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
    const xTicks = [.../* @__PURE__ */ new Set([0, Math.floor(months / 2), months])];
    const d = `M${x(0)} ${y(0)}L${x(months)} ${y(period)}`;
    return `<svg viewBox="0 0 602 190" role="img" aria-label="Cumulative recovered capacity value over ${months} months. Baseline: BDT 0. Scenario: ${money(period)}.">
    ${yTicks.map((tick) => `<line x1="91" y1="${y(tick * scale)}" x2="568" y2="${y(tick * scale)}"/><text x="2" y="${y(tick * scale) + 4}">${tickValue.format(tick * period)}</text>`).join("")}
    ${xTicks.map((tick) => `<text x="${x(tick)}" y="180" text-anchor="middle">${tick} mo</text>`).join("")}
    <text x="2" y="13">BDT</text>
    <path class="scenario-fill" d="${d}V154Z"/>
    <path class="baseline-line" d="M91 154H568"/>
    <path class="scenario-line" d="${d}"/><circle cx="568" cy="${y(period)}" r="4.5" fill="currentColor"/>
  </svg><div class="chart-legend"><span><i></i>Scenario capacity value</span><span><i class="baseline"></i>Baseline, no recovered value</span></div>`;
  }
  function mountKpis(root) {
    let current = "efficiency";
    const measurements = Object.fromEntries(Object.entries(kpis).map(([key, value]) => [key, { base: [...value.base], scenario: [...value.scenario] }]));
    const detail = $("[data-kpi-detail]", root);
    function renderValues() {
      const selected = kpis[current];
      const vals = measurements[current];
      const measures = ["base", "scenario"].map((key) => vals[key].every((v) => v !== "" && Number.isFinite(Number(v)) && Number(v) >= 0) ? selected.calc(...vals[key].map(Number)) : null);
      const max = Math.max(...measures, 1e-9);
      $("[data-kpi-compare]", root).innerHTML = measures.map((value, i) => `<div class="kpi-compare"><p>${i ? "Scenario" : "Baseline"} <strong>${value === null ? "\u2014" : number(value, 2) + " " + selected.unit}</strong></p><div class="kpi-bar" aria-hidden="true"><i class="${i ? "" : "baseline"}" style="width:${value === null ? 0 : value / max * 100}%"></i></div></div>`).join("") + (measures.includes(null) ? '<p class="hint">Check the entries. Ratios need a positive denominator, and counts or times must follow the formula.</p>' : "");
    }
    function render() {
      const selected = kpis[current];
      all("[data-kpi]", root).forEach((control) => control.setAttribute("aria-pressed", String(control.dataset.kpi === current)));
      detail.innerHTML = `<p>${selected.formula}. Enter your own baseline and scenario to compare.</p><div class="field-grid">
      ${["base", "scenario"].flatMap((key) => selected.inputs.map((title, i) => field((key === "base" ? "Baseline" : "Scenario") + " \xB7 " + title, `<input type="number" min="0" step="any" data-measure="${key}" data-index="${i}" value="${measurements[current][key][i]}">`))).join("")}
    </div><div class="field-grid" data-kpi-compare aria-live="polite"></div>`;
      renderValues();
    }
    root.addEventListener("click", (event) => {
      const key = event.target.closest("[data-kpi]")?.dataset.kpi;
      if (key) {
        current = key;
        render();
      }
    });
    detail.addEventListener("input", (event) => {
      const { measure, index } = event.target.dataset;
      if (!measure) return;
      measurements[current][measure][index] = event.target.value;
      renderValues();
    });
    render();
  }
  function mountLab(root) {
    const initial = normalizeScenario(readShared() ?? read("scenario", scenarioDefault));
    root.innerHTML = `<div class="lab-layout">
    <details class="panel lab-inputs" open><summary>Scenario assumptions</summary>
      <form class="tool-form">
        ${scenarioFields.map(({ key, label, max, min = 0 }) => field(label, `<input type="number" name="${key}" min="${min}" max="${max}" step="${key === "months" ? "1" : "any"}" value="${initial[key]}" required>`)).join("")}
        <div class="tool-links">${button("Reset example", "reset")}${button("Copy scenario link", "share")}</div>
        <p class="status" role="status"></p>
      </form>
    </details>
    <div class="panel lab-results">
      <div><div class="panel-head"><h3>Scenario results</h3><span class="node-type">Illustrative model</span></div><dl class="kpi-values" aria-live="polite"></dl></div>
      <div class="recovery-map" aria-label="How hours are recovered"></div>
      <div class="chart"></div>
      <p class="fine-print result-summary"></p>
      <p class="fine-print">Capacity value represents time made available for other work. Estimates exclude recurring costs, implementation delay, taxes, and operational constraints.</p>
      <div class="tool-links" data-scenario-discussion>${link("Discuss This Scenario", "/connect/?attach=scenario#inquiry")}</div>
    </div>
  </div>
  <div class="panel kpi-details"><h3>KPI explorer</h3><div class="pills" role="group" aria-label="KPI">
    ${Object.entries(kpis).map(([key, entry]) => `<button type="button" class="pill" data-kpi="${key}" aria-pressed="false">${entry.title}</button>`).join("")}
    </div><div class="kpi-details" data-kpi-detail></div></div>`;
    const form = $("form", root);
    const results = $(".kpi-values", root);
    const status = $(".status", root);
    let assumptions = initial;
    function publishScenario(attach = false) {
      save("scenario", assumptions);
      const inquiry = $("#inquiry-app");
      return inquiry?.dispatchEvent(new CustomEvent("sixolab:scenario", { cancelable: attach, detail: { scenario: assumptions, attach } })) === false;
    }
    function update() {
      if (!form.checkValidity()) {
        status.textContent = "Enter a value within the allowed range for each assumption.";
        return;
      }
      status.textContent = "";
      assumptions = normalizeScenario(Object.fromEntries(new FormData(form)));
      publishScenario();
      const result = calculateScenario(assumptions);
      results.innerHTML = [
        ["Hours recovered per month", number(result.recovered) + " h"],
        ["Monthly capacity value", money(result.capacity)],
        ["Value over " + result.months + " months", money(result.period)],
        ["Illustrative payback", result.payback === null ? "\u2014" : number(result.payback) + " mo"]
      ].map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("");
      $(".chart", root).innerHTML = plot(result);
      $(".recovery-map", root).innerHTML = [["Manual work", result.hours], ["Suitable for automation", result.hours * result.share / 100], ["Recovered capacity", result.recovered]].map(([title, hours]) => "<div><strong>" + number(hours) + " h</strong><span>" + title + "</span></div>").join("");
      $(".result-summary", root).textContent = `At ${result.share}% suitability and ${result.effectiveness}% effectiveness, ${number(result.recovered)} of ${number(result.hours)} monthly staff-hours could be recovered. At ${money(result.value)} per hour, that equals ${money(result.capacity)} in monthly capacity value.`;
    }
    $("[data-scenario-discussion] a", root).addEventListener("click", (event) => {
      if (!form.reportValidity()) {
        event.preventDefault();
        return;
      }
      const inPlace = !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey);
      if (publishScenario(inPlace)) event.preventDefault();
    });
    form.addEventListener("input", update);
    form.addEventListener("submit", (event) => event.preventDefault());
    form.addEventListener("click", async (event) => {
      const action = event.target.closest("[data-action]")?.dataset.action;
      if (action === "reset") {
        for (const [key, value] of Object.entries(scenarioDefault)) form.elements.namedItem(key).value = value;
        update();
        status.textContent = "Example restored.";
      }
      if (action === "share" && form.reportValidity()) {
        const url = new URL(sitePath("/connect/#lab"), location.href);
        url.searchParams.set("scenario", JSON.stringify({ version: SCENARIO_VERSION, ...assumptions }));
        if (await copyText(url.href)) status.textContent = "Scenario link copied.";
        else status.textContent = url.href;
      }
    });
    update();
    mountKpis(root);
  }

  // src/staff.mjs
  function mountStaff(root) {
    root.innerHTML = `<section class="panel"><h2>Lead inbox</h2><form class="tool-form" data-auth>${field("Staff access token", '<input name="token" type="password" required autocomplete="current-password">')}<div><button class="button button--primary" type="submit">Open Inbox</button></div></form>
  <p class="status" role="status"></p><div class="admin-list"></div><div data-lead></div></section>`;
    const list = $(".admin-list", root), details = $("[data-lead]", root), status = $(".status", root);
    let token = "", selected = "", stages = [];
    async function query(path = "", method = "GET", body) {
      if (!(await loadConfig()).serverAvailable) throw new Error("Open the site through the SIXOLAB server to access the staff inbox.");
      const response = await fetch(sitePath("/api/admin/leads" + path), { method, headers: { Authorization: "Bearer " + token, ...body ? { "Content-Type": "application/json" } : {} }, ...body ? { body: JSON.stringify(body) } : {} });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      return data;
    }
    function error(err) {
      status.textContent = err.message || "The request could not be completed.";
    }
    async function refresh() {
      const data = await query();
      stages = data.stages;
      list.innerHTML = data.leads.length ? data.leads.map(({ id, stage, organization, name }) => `<button class="pill" type="button" data-lead-id="${id}">${escape(organization)} \xB7 ${escape(name)} \xB7 ${escape(stage)}</button>`).join("") : "<p>No inquiries yet.</p>";
    }
    function render({ lead, notes }) {
      details.innerHTML = `<div class="panel"><h3>${escape(lead.organization)}</h3><p>${escape(lead.name)} \xB7 ${escape(lead.email)} \xB7 ${escape(lead.type)}</p>
      <p class="admin-info">${escape(lead.message)}</p><p class="hint">Consent: ${escape(lead.consentVersion)} \xB7 ${escape(lead.date)}</p>
      <details><summary>Attached context</summary><pre class="admin-info">${escape(JSON.stringify(lead.context, null, 2))}</pre></details>
      <form class="tool-form" data-update><div class="field-grid">
      ${field("Stage", `<select name="stage">${stages.map((stage) => option(stage, stage, lead.stage)).join("")}</select>`)}
      ${field("Owner", `<input name="owner" maxlength="100" value="${escape(lead.owner)}">`)}
      ${field("Next action", `<input name="nextAction" maxlength="300" value="${escape(lead.nextAction)}">`)}
      ${field("Due date", `<input name="due" type="date" value="${escape(lead.due)}">`)}
      </div><div><button class="button button--primary" type="submit">Save Status</button></div></form>
      <form class="tool-form" data-note>${field("Add a note", '<textarea name="note" maxlength="1600" required></textarea>')}<div><button class="button button--quiet" type="submit">Save Note</button></div></form>
      ${notes.map((note) => `<p class="tool-note">${escape(note.body)}<br><small>${escape(note.date)}</small></p>`).join("")}
      <div class="tool-links">${button("Close Inquiry", "close")}</div></div>`;
    }
    root.addEventListener("click", async (event) => {
      const id = event.target.closest("[data-lead-id]")?.dataset.leadId;
      if (id) {
        try {
          selected = id;
          status.textContent = "";
          const item = await query("/" + id);
          if (selected === id) render(item);
        } catch (err) {
          error(err);
        }
      }
      if (event.target.closest('[data-action="close"]')) {
        selected = "";
        details.innerHTML = "";
      }
    });
    root.addEventListener("submit", async (event) => {
      event.preventDefault();
      status.textContent = "";
      const values = Object.fromEntries(new FormData(event.target));
      try {
        if (event.target.matches("[data-auth]")) {
          token = values.token;
          selected = "";
          details.innerHTML = "";
          list.innerHTML = "";
          await refresh();
          event.target.reset();
        } else if (selected) {
          const id = selected;
          const note = event.target.matches("[data-note]");
          const item = await query("/" + id + (note ? "/notes" : ""), note ? "POST" : "PATCH", values);
          if (selected === id) render(item);
          await refresh();
          status.textContent = note ? "Note saved." : "Inquiry updated.";
        }
      } catch (err) {
        error(err);
      }
    });
  }

  // src/main.mjs
  var route = document.documentElement.dataset.route;
  if (route === "/" && location.hash === "#lab") {
    location.replace(sitePath("/connect/" + location.search + "#lab"));
  }
  var header = $(".site-header");
  var hero = $(".hero");
  var menu = $(".menu-toggle");
  var nav = $("#navigation");
  var menuOpen = false;
  function toggleMenu(open, returnFocus = false) {
    menuOpen = open;
    menu?.setAttribute("aria-expanded", String(open));
    menu?.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    nav?.classList.toggle("is-open", open);
    if (returnFocus) menu?.focus();
  }
  menu?.addEventListener("click", () => toggleMenu(!menuOpen));
  nav?.addEventListener("click", (event) => {
    if (event.target.closest("a")) toggleMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuOpen) toggleMenu(false, true);
  });
  matchMedia("(min-width:768px)").addEventListener("change", () => toggleMenu(false));
  function headerState() {
    if (!header) return;
    const atLanding = route === "/" && scrollY <= 0;
    header.classList.toggle("is-scrolled", route === "/" ? !atLanding : scrollY > 18);
    if (atLanding && menuOpen) toggleMenu(false);
  }
  headerState();
  addEventListener("pageshow", headerState);
  addEventListener("scroll", headerState, { passive: true });
  function paintAboutRoadmap(roadmap) {
    const canvas2 = $("canvas", roadmap);
    const { width, height, left, top } = canvas2.getBoundingClientRect();
    if (!width || !height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas2.width = Math.round(width * dpr);
    canvas2.height = Math.round(height * dpr);
    const context = canvas2.getContext("2d");
    if (!context) return;
    context.scale(dpr, dpr);
    const points = all(".about-roadmap-node", roadmap).map((node) => {
      const rect = node.getBoundingClientRect();
      return [rect.left + rect.width / 2 - left, rect.top + rect.height / 2 - top];
    });
    const anchors = [[0, points[0][1] + height * 0.14], ...points, [width, points.at(-1)[1] - height * 0.14]];
    const slopes = anchors.map((_, index) => {
      const [leftX, leftY] = anchors[Math.max(0, index - 1)];
      const [rightX, rightY] = anchors[Math.min(anchors.length - 1, index + 1)];
      return (rightY - leftY) / (rightX - leftX);
    });
    function trace() {
      context.beginPath();
      context.moveTo(...anchors[0]);
      anchors.slice(1).forEach(([x, y], index) => {
        const [previousX, previousY] = anchors[index];
        const bend = (x - previousX) / 3;
        context.bezierCurveTo(previousX + bend, previousY + bend * slopes[index], x - bend, y - bend * slopes[index + 1], x, y);
      });
    }
    const fill = context.createLinearGradient(0, 0, 0, height);
    fill.addColorStop(0, "#ff6b372b");
    fill.addColorStop(1, "#6b0f1205");
    trace();
    context.lineTo(width, height);
    context.lineTo(0, height);
    context.closePath();
    context.fillStyle = fill;
    context.fill();
    const stroke = context.createLinearGradient(0, 0, width, 0);
    stroke.addColorStop(0, "#702a1d");
    stroke.addColorStop(0.26, "#ff5a1f");
    stroke.addColorStop(1, "#ff8b5c");
    trace();
    context.strokeStyle = stroke;
    context.lineWidth = 3;
    context.shadowColor = "#ff5a1f8a";
    context.shadowBlur = 12;
    context.stroke();
  }
  var aboutRoadmap = $(".about-roadmap-visual");
  if (aboutRoadmap) {
    paintAboutRoadmap(aboutRoadmap);
    new ResizeObserver(() => paintAboutRoadmap(aboutRoadmap)).observe(aboutRoadmap);
  }
  var motion = window.gsap;
  var trigger = window.ScrollTrigger;
  if (motion && trigger) {
    motion.registerPlugin(trigger);
    const mm = motion.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const intro = all("[data-enter-item]");
      const art = $(".hero-art");
      const contact = $(".hero-contact");
      motion.from(intro, { y: 14, opacity: 0.65, duration: 0.72, ease: "power3.out", stagger: 0.075, clearProps: "opacity,transform" });
      if (art && contact) {
        motion.timeline({ defaults: { ease: "power3.out" } }).from(art, { opacity: 0.5, y: 24, duration: 1.12, clearProps: "opacity,transform" }, 0.12).from(contact, { opacity: 0, scale: 0.35, duration: 0.55, clearProps: "opacity,transform" }, 0.72);
      }
      const arches = $(".story-arches");
      if (arches) {
        motion.from(arches, { opacity: 0.55, y: 13, duration: 1.15, ease: "power3.out", clearProps: "opacity,transform", scrollTrigger: { trigger: "#complexity", start: "top 88%", once: true } });
      }
      const aboutCore = $(".about-core");
      if (aboutCore) {
        motion.from(aboutCore, { opacity: 0.7, y: 10, duration: 0.86, ease: "power3.out", clearProps: "opacity,transform", scrollTrigger: { trigger: aboutCore, start: "top 90%", once: true } });
      }
    });
    mm.add("(min-width: 960px) and (prefers-reduced-motion: no-preference)", () => {
      const visual = $(".hero-visual");
      if (!hero || !visual) return;
      motion.to(visual, {
        y: -14,
        ease: "none",
        scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 0.8 }
      });
    });
  }
  var mounts = [
    ["#lab-app", mountLab],
    ["#catalog-app", mountCatalog],
    ["#ecosystem-app", mountEcosystem],
    ["#builder-app", mountBuilder],
    ["#discovery-app", mountDiscovery],
    ["#inquiry-app", mountInquiry],
    ["#staff-app", mountStaff]
  ];
  for (const [selector, mount] of mounts) {
    const element = $(selector);
    if (!element) continue;
    try {
      mount(element);
    } catch (error) {
      console.error(error);
      element.innerHTML = '<p class="tool-note" role="alert">This tool could not load. Reload the page to try again.</p>';
    }
  }
  if (location.hash === "#lab") $("#lab")?.scrollIntoView({ behavior: "instant", block: "start" });
  function approvedImage(src, alt) {
    const image = new Image();
    image.src = sitePath(src);
    image.alt = alt;
    image.loading = "lazy";
    return image;
  }
  if ($("[data-booking], [data-work-stage], [data-founder-art]")) {
    loadConfig().then((config) => {
      if (!config) return;
      for (const link2 of all("[data-booking]")) {
        if (config.booking) {
          link2.href = config.booking;
          link2.hidden = false;
        }
      }
      for (const holder of all("[data-founder-art]")) {
        if (config.portrait) {
          holder.replaceChildren(approvedImage(config.portrait, "Irfan Sadiq Mahi"));
          holder.removeAttribute("aria-hidden");
        }
      }
      for (const holder of all("[data-work-stage]")) {
        if (!config.desktop) continue;
        const preview = document.createElement("div");
        preview.className = "preview";
        const image = approvedImage(config.desktop, "FameWoven website, desktop view");
        if (config.mobile && route.startsWith("/work/")) {
          let mode = "desktop";
          const select = document.createElement("div");
          select.className = "pills";
          for (const [key, title] of [["desktop", "Desktop view"], ["mobile", "Mobile view"]]) {
            const button2 = document.createElement("button");
            button2.className = "pill";
            button2.type = "button";
            button2.textContent = title;
            button2.setAttribute("aria-pressed", String(key === mode));
            button2.addEventListener("click", () => {
              mode = key;
              preview.dataset.mode = mode;
              image.src = sitePath(config[key]);
              image.alt = "FameWoven website, " + mode + " view";
              all("button", select).forEach((control) => control.setAttribute("aria-pressed", String(control === button2)));
            });
            select.append(button2);
          }
          preview.append(select);
        }
        preview.append(image);
        holder.replaceWith(preview);
      }
    }).catch(() => {
    });
  }
})();
