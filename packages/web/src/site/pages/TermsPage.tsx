import { CONTACT_EMAIL, LAST_UPDATED_TERMS } from '../config';
import { PageHero } from './shared';

export function TermsPage() {
  return (
    <>
      <PageHero title="Terms of use" lead="The plain rules for using Spashta while it is free." />
      <section className="s-band" aria-labelledby="tm-h">
        <div className="s-wrap s-prose">
          <p className="note">Last updated {LAST_UPDATED_TERMS}.</p>
          <h2 id="tm-h" className="s-h2">What Spashta is</h2>
          <p>Spashta is a free web tool, provided by Vidyaai, that calculates project-management measures from data you load. The results depend on your data and on the settings you enter. They are a guide for your own judgement, not professional, legal or financial advice. Check important figures against your own records.</p>
          <h2 className="s-h2">Your data</h2>
          <p>The files you load are read in your browser and are not sent to us (see Privacy). You are responsible for the data you load and for keeping your own backups, including the snapshots saved in your browser, which are lost if you clear your browser data.</p>
          <h2 className="s-h2">Using Spashta</h2>
          <p>You may use Spashta, free of charge, for your own work or your organisation's internal work. You may not copy it, resell it, host it for others, reverse engineer it or build a competing product from it, except where the law allows. Spashta includes third-party open-source libraries that stay under their own licences. Tool and vendor names such as Jira, Azure DevOps and Microsoft Project are used only to describe file formats; they belong to their owners and Spashta has no connection with them.</p>
          <h2 className="s-h2">No warranty</h2>
          <p>Spashta is provided "as is", without any promise that it is correct, complete, always available or suitable for a particular purpose. We may change or remove features, or stop the service, at any time. We aim to correct errors that are reported to us, but we cannot promise to.</p>
          <h2 className="s-h2">Limit of liability</h2>
          <p>To the extent the law allows, Vidyaai is not liable for any loss or damage arising from using Spashta or relying on its results, including lost profit, lost data or decisions made on the figures shown. Nothing here limits any right you have by law that cannot be limited.</p>
          <h2 className="s-h2">Changes and law</h2>
          <p>We may update these terms; the date above shows the latest version, and using Spashta after a change means you accept it. These terms are governed by the laws of India, and any legal proceeding about these terms or about Spashta is subject to the exclusive jurisdiction of the courts in India.</p>
          <h2 className="s-h2">Contact</h2>
          <p>Questions about these terms: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>
        </div>
      </section>
    </>
  );
}
