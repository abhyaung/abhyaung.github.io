import React, { useEffect, useRef } from 'react';
import { getCaseStudy } from './caseStudies';
import './caseStudy.css';

const ProjectCaseStudy = ({ slug }) => {
  const study = getCaseStudy(slug);
  const title = study?.title || 'Case study not found';
  const heading = useRef(null);

  useEffect(() => {
    const siteTitle = document.title;
    document.title = `${title} | Abhyaung Havale`;
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
    return () => { document.title = siteTitle; };
  }, [title]);

  const links = study ? [
    ...(study.link ? [['Source code', study.link]] : []),
    ...(study.demo ? [['Live product', study.demo]] : []),
    ...(study.evidence || []),
  ] : [];

  return (
    <main className="case container" aria-labelledby="case-title">
      <a className="case_back" href="#work">All projects</a>
      <article>
        <header className="case_intro">
          {study && <p className="case_category">{study.category}</p>}
          <h1 id="case-title" ref={heading} tabIndex={-1}>{title}</h1>
          {study && <p className="case_summary">{study.description}</p>}
          {links.length > 0 && (
            <div className="case_links">
              {links.map(([label, url]) => (
                <a className="btn btn--outline" href={url} key={url} target="_blank" rel="noopener noreferrer">{label}</a>
              ))}
            </div>
          )}
        </header>
        {study && (
          <div className="case_story">
            {study.metrics && (
              <dl className="case_metrics">
                {study.metrics.map(([value, label]) => (
                  <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                ))}
              </dl>
            )}
            <section><h2>The problem</h2><p>{study.problem}</p></section>
            <section><h2>Why this approach</h2><p>{study.decision}</p></section>
            <section><h2>What I built</h2><p>{study.built}</p></section>
            {study.example && (
              <aside className="case_example">
                <h2>{study.example[0]}</h2>
                <p><strong>{study.example[1]}</strong></p>
                <p>{study.example[2]}</p>
              </aside>
            )}
            <section><h2>How I tested it</h2><p>{study.tested}</p></section>
            {study.next && <section><h2>What I’d test next</h2><p>{study.next}</p></section>}
          </div>
        )}
      </article>
    </main>
  );
};

export default ProjectCaseStudy;
