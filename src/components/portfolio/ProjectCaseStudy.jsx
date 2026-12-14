import React, { useEffect, useRef } from 'react';
import { getCaseStudy } from './caseStudies';
import './caseStudy.css';

const Paras = ({ text }) => (Array.isArray(text)
  ? text.map((para) => <p key={para}>{para}</p>)
  : <p>{text}</p>);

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
            {study.context && <section><h2>Context</h2><Paras text={study.context} /></section>}
            <section><h2>The problem</h2><p>{study.problem}</p></section>
            {study.wentWrong && (
              <section>
                <h2>What went wrong, in order</h2>
                <ol className="case_list">{study.wentWrong.map((item) => <li key={item}>{item}</li>)}</ol>
              </section>
            )}
            {study.options && (
              <section>
                <h2>Options I weighed</h2>
                <div className="case_options">
                  {study.options.map((option) => (
                    <div className={`case_option${option.chosen ? ' case_option--chosen' : ''}`} key={option.name}>
                      <h3>{option.name}{option.chosen && <span className="case_badge">Chosen</span>}</h3>
                      {option.pros && <p><strong>For:</strong> {option.pros}</p>}
                      {option.cons && <p><strong>Against:</strong> {option.cons}</p>}
                    </div>
                  ))}
                </div>
              </section>
            )}
            <section><h2>{study.options ? 'How I decided' : 'Why this approach'}</h2><Paras text={study.decision} /></section>
            <section><h2>What I built</h2><Paras text={study.built} /></section>
            {study.example && (
              <aside className="case_example">
                <h2>{study.example[0]}</h2>
                <p><strong>{study.example[1]}</strong></p>
                <p>{study.example[2]}</p>
              </aside>
            )}
            <section>
              <h2>How I tested it</h2>
              <Paras text={study.tested} />
              {study.results && study.results.map((table) => (
                <div className="case_table" key={table.caption}>
                  <table>
                    <caption>{table.caption}</caption>
                    <thead><tr>{table.head.map((cell) => <th scope="col" key={cell}>{cell}</th>)}</tr></thead>
                    <tbody>
                      {table.rows.map((row) => (
                        <tr key={row.join('|')}>{row.map((cell, i) => <td key={i}>{cell}</td>)}</tr>
                      ))}
                    </tbody>
                  </table>
                  {table.note && <p className="case_note">{table.note}</p>}
                </div>
              ))}
            </section>
            {study.tradeoffs && (
              <section>
                <h2>Trade-offs and reversals</h2>
                <ul className="case_list">{study.tradeoffs.map((item) => <li key={item}>{item}</li>)}</ul>
              </section>
            )}
            {study.next && <section><h2>What I’d do next</h2><Paras text={study.next} /></section>}
            {study.stack && <section><h2>Stack</h2><p className="case_stack">{study.stack}</p></section>}
          </div>
        )}
      </article>
    </main>
  );
};

export default ProjectCaseStudy;
