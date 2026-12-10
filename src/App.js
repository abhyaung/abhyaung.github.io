import React, { useEffect, useState } from 'react';
import Nav from './components/nav/Nav';
import Hero from './components/hero/Hero';
import About from './components/about/About';
import Portfolio from './components/portfolio/Portfolio';
import ProjectCaseStudy from './components/portfolio/ProjectCaseStudy';
import Skills from './components/skills/Skills';
import Resume from './components/resume/Resume';
import Contact from './components/contact/Contact';
import Footer from './components/shared/Footer';

const App = () => {
  const [hash, setHash] = useState(() => window.location.hash);
  const [theme, setTheme] = useState(() => localStorage.getItem('portfolio-theme') || 'light');
  const caseSlug = hash.startsWith('#/projects/') ? hash.slice('#/projects/'.length) : null;

  useEffect(() => {
    const syncHash = () => setHash(window.location.hash);
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  const showingCase = caseSlug !== null;
  useEffect(() => {
    if (!showingCase && hash.startsWith('#')) {
      document.getElementById(hash.slice(1))?.scrollIntoView?.();
    }
  }, [hash, showingCase]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('portfolio-theme', theme);
  }, [theme]);

  return (
    <>
      <Nav theme={theme} toggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))} />
      {showingCase ? <ProjectCaseStudy key={caseSlug} slug={caseSlug} /> : <main>
        <Hero />
        <About />
        <Portfolio />
        <Skills />
        <Resume />
        <Contact />
      </main>}
      <Footer />
    </>
  );
};

export default App;
