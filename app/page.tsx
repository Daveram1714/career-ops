"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Application = {
  id: string;
  company: string;
  role: string;
  place: string;
  date: string;
  stage: "Applied" | "Interview" | "Shortlisted" | "Offer" | "Rejected";
  tone: string;
  mark: string;
  color: string;
};

const stageTone: Record<Application["stage"], string> = { Applied: "blue", Interview: "violet", Shortlisted: "green", Offer: "green", Rejected: "red" };
type Job = { id: string; title: string; company: string; place: string; tags: string[]; match: number };
type Profile = { name: string; headline: string; location: string; experienceYears: number; experienceMonths: number; email: string; phone: string; linkedin: string; github: string; portfolio: string; skills: string[] };
const nav = [{ label: "Overview", href: "/", icon: "grid" }, { label: "Discover jobs", href: "/discover-jobs", icon: "search" }, { label: "Applications", href: "/applications", icon: "briefcase" }, { label: "Companies", href: "/companies", icon: "building" }, { label: "My profile", href: "/profile", icon: "user" }];

function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const paths: Record<string, React.ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></>,
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    briefcase: <><rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18m-11 0v2h4v-2"/></>,
    building: <><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 7h1m4 0h1M9 11h1m4 0h1M9 15h1m4 0h1M10 21v-3h4v3"/></>,
    user: <><circle cx="12" cy="8" r="4"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 13h4"/></>,
    arrow: <><path d="M7 17 17 7M7 7h10v10"/></>,
    spark: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Zm7 12 1 2.5 2.5 1-2.5 1L19 22l-1-2.5-2.5-1 2.5-1 1-2.5Z"/></>,
    filter: <><path d="M4 7h16M7 12h10m-7 5h4"/><circle cx="8" cy="7" r="1.5"/><circle cx="15" cy="12" r="1.5"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/></>,
    plus: <path d="M12 5v14m-7-7h14"/>,
    check: <path d="m5 12 4 4L19 6"/>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export default function Home({ view = "Overview" }: { view?: string }) {
  const active = view;
  const [filter, setFilter] = useState("All applications");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<Application[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [companies, setCompanies] = useState<string[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [ready, setReady] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [today, setToday] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/dashboard", { cache: "no-store" }).then((response) => {
      if (!response.ok) throw new Error("Could not load dashboard data");
      return response.json();
    }).then((data) => {
      setItems((data.applications as Omit<Application, "tone" | "mark" | "color">[]).map((entry, index) => ({ ...entry, tone: stageTone[entry.stage], mark: entry.company[0]?.toUpperCase() || "?", color: ["#e8f1ff", "#fff0e9", "#e8f6ef", "#eff0ff"][index % 4] })));
      setJobs(data.jobs);
      setCompanies(data.companies);
      setProfile(data.profile);
    }).catch(() => setError("Could not load dashboard data from the API."))
      .finally(() => setReady(true));
    setToday(new Intl.DateTimeFormat("en-IN", { weekday: "long", month: "long", day: "numeric" }).format(new Date()));
  }, []);
  useEffect(() => {
    if (ready && !error) fetch("/api/dashboard", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ applications: items }) }).catch(() => setError("Could not save changes to the API."));
  }, [items, ready, error]);
  const visibleApps = useMemo(() => items.filter((item) => (filter === "All applications" || item.stage === filter) && `${item.company} ${item.role}`.toLowerCase().includes(query.toLowerCase())), [items, filter, query]);
  const interviews = items.filter((item) => item.stage === "Interview").length;
  function addApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const company = String(form.get("company")).trim();
    const role = String(form.get("role")).trim();
    if (!company || !role) return;
    const stage = String(form.get("stage")) as Application["stage"];
    const palette = ["#e8f1ff", "#fff0e9", "#e8f6ef", "#eff0ff", "#f2eaff"];
    setItems((old) => [{ id: crypto.randomUUID(), company, role, place: String(form.get("place") || "Location not set"), date: "Today", stage, tone: stageTone[stage], mark: company[0].toUpperCase(), color: palette[old.length % palette.length] }, ...old]);
    setShowAdd(false);
  }

  return (
    <main className="shell" data-page={active}>
      <aside className="sidebar">
        <a className="brand" href="#overview"><span className="brand-mark"><span/><span/><span/><span/></span><span>career<span className="brand-light">ops</span></span><span className="brand-beta">BETA</span></a>
        <div className="workspace-label">WORKSPACE</div>
        <div className="workspace"><div className="workspace-avatar">{profile?.name[0] || "D"}</div><div><strong>{profile?.name || "Your search"}’s search</strong><small>Personal workspace</small></div><span className="chevrons">⌃<br/>⌄</span></div>
        <div className="nav-label">MENU</div>
        <nav className="nav-list" aria-label="Main navigation">{nav.map((item) => <Link key={item.label} href={item.href} className={`nav-item ${active === item.label ? "selected" : ""}`}><Icon name={item.icon}/><span>{item.label}</span>{item.label === "Applications" && <span className="nav-count">{items.length}</span>}</Link>)}</nav>
        <div className="sidebar-bottom"><div className="coach-card"><div className="coach-icon"><Icon name="spark" size={17}/></div><strong>Your next move</strong><p>{jobs.length} roles are in your predefined job list.</p><Link href="/discover-jobs">Explore matches <span>→</span></Link><div className="coach-orb"/></div><div className="help-row"><span className="help-dot">?</span><span>Help &amp; feedback</span></div><div className="mini-profile"><div className="avatar">{profile?.name.split(" ").map((part) => part[0]).join("") || "DA"}</div><div><strong>{profile?.name || "Loading profile"}</strong><small>{profile?.location || ""}</small></div><span className="more">···</span></div></div>
      </aside>

      <section className="main-area" id="overview">
        <header className="topbar"><div className="breadcrumbs">Workspace <span>/</span> <strong>{active}</strong></div><div className="top-actions"><button className="icon-button" aria-label="Notifications"><Icon name="bell"/><i/></button><div className="top-divider"/><button className="avatar top-avatar" aria-label="Profile">DA</button></div></header>
        <div className="content">
          <div className="dynamic-toolbar"><span>Changes save automatically on this device</span><button onClick={() => setShowAdd(true)}><Icon name="plus" size={15}/> Add application</button></div>
          {error && <div className="api-error" role="alert">{error}</div>}
          <div className="welcome-row"><div><div className="eyebrow"><span className="live-dot"/> YOUR CAREER HQ</div><h1>Good morning, {profile?.name.split(" ")[0] || "there"} <span className="wave">✳</span></h1><p className="welcome-sub">A little progress every day gets you closer to the right role.</p></div><button className="date-pill"><Icon name="calendar" size={15}/> {today || "Your job search"} <span className="date-chevron">⌄</span></button></div>
          <section className="hero-banner"><div className="hero-copy"><div className="hero-chip"><Icon name="spark" size={13}/> YOUR WEEKLY BRIEF</div><h2>Make your next move<br/>a <span>good one.</span></h2><p>{jobs.length} predefined roles from your API data are ready to explore.</p><Link className="hero-cta" href="/discover-jobs">See your job matches <span>→</span></Link></div><div className="hero-art" aria-hidden="true"><div className="art-ring ring-one"/><div className="art-ring ring-two"/><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/><div className="art-star star-one">✳</div><div className="art-star star-two">✦</div><div className="art-star star-three">✳</div><div className="art-core"><div className="core-mark"><span/><span/><span/><span/></div></div><div className="art-note note-top"><span className="note-icon">↗</span><span><strong>{jobs[0]?.title || "Your next role"}</strong><small>{jobs[0]?.match ?? 0}% match</small></span></div><div className="art-note note-bottom"><span className="note-spark">✦</span><span><strong>{jobs.length} roles</strong><small>from your data</small></span></div></div><div className="hero-index">01 <span>/ 03</span></div></section>

          <section className="metrics-grid" aria-label="Job search summary"><article className="metric-card"><div className="metric-top"><span className="metric-icon lavender"><Icon name="briefcase" size={17}/></span><span className="metric-change positive">Live total</span></div><div className="metric-value">{items.length}</div><div className="metric-label">Applications tracked</div><div className="metric-foot"><span className="sparkline spark-blue">▁▂▁▃▂▄▅▃▆</span><span>Across all stages</span></div></article><article className="metric-card"><div className="metric-top"><span className="metric-icon peach"><Icon name="search" size={17}/></span><span className="metric-change neutral">From your list</span></div><div className="metric-value">{items.filter((item) => item.stage === "Shortlisted" || item.stage === "Offer").length}</div><div className="metric-label">Shortlisted / offers</div><div className="metric-foot"><span className="sparkline spark-peach">▂▁▃▂▄▂▅▆▅</span><span>Promising leads</span></div></article><article className="metric-card"><div className="metric-top"><span className="metric-icon mint"><Icon name="calendar" size={17}/></span><span className="metric-change positive">In progress</span></div><div className="metric-value">{interviews}</div><div className="metric-label">Interviews</div><div className="metric-foot"><span className="metric-stage"><i/><i/><i/><i/></span><span>Keep your pipeline moving</span></div></article><article className="metric-card profile-metric"><div className="metric-top"><span className="metric-icon yellow"><Icon name="user" size={17}/></span><span className="metric-change positive">Resume added</span></div><div className="profile-score"><div className="metric-value">{profile ? `${profile.experienceYears} yr ${profile.experienceMonths} mo` : "—"}</div></div><div className="metric-label">Professional experience</div><Link className="text-link" href="/profile">View your profile <span>→</span></Link></article></section>

          <div className="section-grid"><section className="panel applications-panel"><div className="panel-heading"><div><div className="section-kicker">YOUR PIPELINE</div><h2>Recent applications <span className="heading-count">{items.length}</span></h2></div><button className="subtle-link" onClick={() => setShowAdd(true)}><Icon name="plus" size={13}/> Add new</button></div><div className="table-tools"><label className="table-search"><Icon name="search" size={15}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search applications" aria-label="Search applications"/></label><label className="select-wrap"><Icon name="filter" size={15}/><select aria-label="Filter by status" value={filter} onChange={(e) => setFilter(e.target.value)}><option>All applications</option>{Object.keys(stageTone).map((stage) => <option key={stage}>{stage}</option>)}</select></label></div><div className="application-table"><div className="table-head"><span>COMPANY &amp; ROLE</span><span>STATUS</span><span>APPLIED</span><span/></div>{visibleApps.length ? visibleApps.map((item) => <div className="application-row" key={item.id}><div className="company-cell"><div className="company-logo" style={{ background: item.color }}>{item.mark}</div><div><strong>{item.company}</strong><small>{item.role} <span>·</span> {item.place}</small></div></div><div><select className={`status-pill ${stageTone[item.stage]}`} aria-label={`Update ${item.company} status`} value={item.stage} onChange={(event) => { const stage = event.target.value as Application["stage"]; setItems((old) => old.map((entry) => entry.id === item.id ? { ...entry, stage, tone: stageTone[stage] } : entry)); }}><option>Applied</option><option>Interview</option><option>Shortlisted</option><option>Offer</option><option>Rejected</option></select></div><div className="applied-date">{item.date}</div><button className="row-more" aria-label={`Remove ${item.company}`} onClick={() => setItems((old) => old.filter((entry) => entry.id !== item.id))}>×</button></div>) : <div className="empty-state">No applications match that search.</div>}</div><button className="mobile-view-all" onClick={() => setShowAdd(true)}>Add an application →</button></section>

          <section className="panel matches-panel"><div className="panel-heading"><div><div className="section-kicker">FROM YOUR API DATA</div><h2>Job matches</h2></div><Link className="round-arrow" aria-label="See all job matches" href="/discover-jobs"><Icon name="arrow" size={16}/></Link></div><div className="job-list">{jobs.map((job, index) => <article className="job-card" key={job.id}><div className="job-top"><div className="company-logo job-logo" style={{ background: ["#fff0df", "#e8f1ff", "#f2eaff"][index % 3] }}>{job.company[0]}</div><div className="job-info"><h3>{job.title}</h3><p>{job.company} <span>·</span> {job.place}</p></div><span className="match-score">{job.match}% <small>match</small></span></div><div className="job-tags">{job.tags.map((tag) => <span key={tag}>{tag}</span>)}</div><a className="job-action" href={`https://in.indeed.com/jobs?q=${encodeURIComponent(job.title)}&l=${encodeURIComponent(job.place)}`} target="_blank" rel="noreferrer">Find similar roles <Icon name="arrow" size={14}/></a></article>)}</div><Link className="all-jobs-link" href="/discover-jobs">Explore all matches <span>→</span></Link></section></div>

          <section className="panel directory-panel"><div className="section-kicker">COMPANY DIRECTORY</div><h2>Companies in your search</h2><div className="directory-grid">{companies.map((company) => <div className="directory-company" key={company}><span className="company-logo">{company[0]}</span><strong>{company}</strong><span>{items.filter((item) => item.company === company).length} tracked</span></div>)}</div></section>

          {profile && <section className="panel profile-panel"><div className="section-kicker">PROFILE FROM API</div><h2>{profile.name}</h2><p>{profile.headline}</p><p>{profile.location} · {profile.experienceYears} years {profile.experienceMonths} months experience</p><div className="profile-skills">{profile.skills.map((skill) => <span key={skill}>{skill}</span>)}</div><div className="profile-links"><a href={`mailto:${profile.email}`}>{profile.email}</a><a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a><a href={profile.github} target="_blank" rel="noreferrer">GitHub ↗</a><a href={profile.portfolio} target="_blank" rel="noreferrer">Portfolio ↗</a></div></section>}

          <footer className="footer"><span>Small steps. Big career energy. <b>✳</b></span><span>Made for your next chapter <i>♥</i></span></footer>
        </div>
      </section>
      {showAdd && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowAdd(false); }}><section className="application-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button className="modal-close" aria-label="Close" onClick={() => setShowAdd(false)}>×</button><div className="section-kicker">YOUR PIPELINE</div><h2 id="modal-title">Add an application</h2><p>Keep your job search progress in one place.</p><form onSubmit={addApplication}><label>Company<input name="company" required autoFocus placeholder="e.g. Freshworks"/></label><label>Role title<input name="role" required placeholder="e.g. Full Stack Developer"/></label><label>Location<input name="place" placeholder="e.g. Coimbatore · Hybrid"/></label><label>Status<select name="stage"><option>Applied</option><option>Interview</option><option>Shortlisted</option><option>Offer</option><option>Rejected</option></select></label><div className="modal-actions"><button type="button" onClick={() => setShowAdd(false)}>Cancel</button><button type="submit">Save application</button></div></form></section></div>}
    </main>
  );
}
