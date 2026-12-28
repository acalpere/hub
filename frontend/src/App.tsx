import { StudyDocumentsPage } from "./pages/StudyDocumentsPage";
import { useEffect, useRef } from "react";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router";
import { useAuth } from "./auth";
import { Layout } from "./Layout";
import { LoadingSpinner } from "./components/LoadingSpinner";
import { HomePage } from "./pages/HomePage";
import { AppFramePage } from "./pages/AppFramePage";
import { CalendarLinkPage } from "./pages/CalendarLinkPage";
import { AwsLayout } from "./components/AwsAskBar";
import { AwsArchitecture, AwsArchitectures, AwsHome, AwsNeed, AwsNeeds, AwsService, AwsServices } from "./pages/AwsPage";
import { AwsDrawer } from "./pages/AwsDrawerPage";
import { AwsStudy } from "./pages/AwsStudyPage";
import { TfmLayout } from "./components/TfmAskBar";
import { TfmArchitecture, TfmArchitectures, TfmChapter, TfmChapters, TfmConcept, TfmConcepts, TfmHome } from "./pages/TfmPage";
import { TfmDrawer } from "./pages/TfmDrawerPage";
import { TfmDecisions } from "./pages/TfmDecisionsPage";
import { TfmMemoryPage } from "./pages/TfmMemoryPage";
import { TfmReview } from "./pages/TfmReview";
import { TfmStudy } from "./pages/TfmStudyPage";
import { GciLayout } from "./components/GciAskBar";
import { GciExams, GciHome, GciSources, GciTopic, GciTopics } from "./pages/GciPage";
import { GciDrawer } from "./pages/GciDrawerPage";
import { GciStudy } from "./pages/GciStudyPage";
import { GciOfficialQuestions } from "./pages/GciOfficialQuestionsPage";
import { GciDocuments } from "./pages/GciDocumentsPage";
import { GciHighlights } from "./pages/GciHighlightsPage";
import { AwsHighlights } from "./pages/AwsHighlightsPage";
import { AwsExam } from "./pages/AwsExamPage";
import { GlossaryPage } from "./pages/GlossaryPage";
import { EnglishLayout } from "./components/EnglishLayout";
import { PrepositionsHome, PrepositionsSection, PrepositionsTest, PrepositionsTranslate } from "./pages/PrepositionsPage";
import { PhrasalHome, PhrasalList, PhrasalParticles, PhrasalSort } from "./pages/PhrasalPage";
import { PhrasalPractice } from "./pages/PhrasalPracticePage";
import { PhrasalTalk } from "./pages/PhrasalTalkPage";
import { EnglishDrawer } from "./pages/EnglishDrawerPage";
import { CostsPage } from "./pages/CostsPage";
import { CyranoPage } from "./pages/CyranoPage";
import { GestioLayout } from "./pages/GestioPage";
import { GeneralPage } from "./pages/GeneralPage";
import { HubPage } from "./pages/HubPage";
import { LoginPage } from "./pages/LoginPage";
import { ProfilePage } from "./pages/ProfilePage";
import { SecurityPage } from "./pages/SecurityPage";
import { UsersPage } from "./pages/UsersPage";
import { VersesPage } from "./pages/VersesPage";
import { VerifyPage } from "./pages/VerifyPage";

function RequireAuth({ admin = false }: { admin?: boolean }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <LoadingSpinner />;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  if (admin && user.role !== "admin") return <Navigate to="/" replace />;
  return <Outlet />;
}

/** L'entrada, al damunt de la pàgina oberta: el que s'hi estava fent continua on era. Amb Esc no se'n va. */
function SignInAgain() {
  const dialog = useRef<HTMLDialogElement>(null);
  const open = () => dialog.current?.showModal();
  useEffect(open, []);
  return (
    <dialog ref={dialog} className="sign-in-again" aria-label="Torna a entrar" onClose={open}>
      <LoginPage />
    </dialog>
  );
}

export function App() {
  const { expired } = useAuth();
  return (
    <>
      {expired && <SignInAgain />}
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/mare/:token" element={<CalendarLinkPage />} />
        <Route element={<Layout />}>
          <Route element={<RequireAuth />}>
            <Route index element={<HomePage />} />
            <Route path="perfil" element={<ProfilePage />} />
            <Route path="verificar" element={<VerifyPage />} />
            <Route path="cyrano" element={<CyranoPage />} />
            <Route path="app/:slug" element={<AppFramePage />} />
          </Route>
          <Route element={<RequireAuth admin />}>
            <Route path="aws" element={<AwsLayout />}>
              <Route index element={<AwsHome />} />
              <Route path="necessitats" element={<AwsNeeds />} />
              <Route path="necessitats/:slug" element={<AwsNeed />} />
              <Route path="quiz" element={<AwsStudy />} />
              <Route path="calaix" element={<AwsDrawer />} />
              <Route path="documents" element={<StudyDocumentsPage key="aws" area="aws" />} />
              <Route path="glossari" element={<GlossaryPage key="aws" section="aws" />} />
              <Route path="subratllats" element={<AwsHighlights />} />
              <Route path="simulacre" element={<AwsExam />} />
              <Route path="serveis" element={<AwsServices />} />
              <Route path="serveis/:slug" element={<AwsService />} />
              <Route path="arquitectures" element={<AwsArchitectures />} />
              <Route path="arquitectures/:slug" element={<AwsArchitecture />} />
            </Route>
            <Route path="tfm" element={<TfmLayout />}>
              <Route index element={<TfmHome />} />
              <Route path="capitols" element={<TfmChapters />} />
              <Route path="capitols/:slug" element={<TfmChapter />} />
              <Route path="conceptes" element={<TfmConcepts />} />
              <Route path="conceptes/:slug" element={<TfmConcept />} />
              <Route path="arquitectura" element={<TfmArchitectures />} />
              <Route path="arquitectura/:slug" element={<TfmArchitecture />} />
              <Route path="quiz" element={<TfmStudy />} />
              <Route path="calaix" element={<TfmDrawer />} />
              <Route path="documents" element={<StudyDocumentsPage key="tfm" area="tfm" />} />
              <Route path="glossari" element={<GlossaryPage key="tfm" section="tfm" />} />
              <Route path="decisions" element={<TfmDecisions />} />
              <Route path="repas" element={<TfmReview />} />
              <Route path="memoria" element={<TfmMemoryPage />} />
            </Route>
            <Route path="gci" element={<GciLayout />}>
              <Route index element={<GciHome />} />
              <Route path="temari" element={<GciTopics />} />
              <Route path="temari/:slug" element={<GciTopic />} />
              <Route path="fonts" element={<GciSources />} />
              <Route path="examens" element={<GciExams />} />
              <Route path="preguntes" element={<GciOfficialQuestions />} />
              <Route path="documentacio" element={<GciDocuments />} />
              <Route path="quiz" element={<GciStudy />} />
              <Route path="calaix" element={<GciDrawer />} />
              <Route path="documents" element={<StudyDocumentsPage key="gci" area="gci" />} />
              <Route path="glossari" element={<GlossaryPage key="gci" section="gci" />} />
              <Route path="subratllats" element={<GciHighlights />} />
            </Route>
            <Route path="angles" element={<EnglishLayout />}>
              <Route index element={<Navigate to="/phrasal" replace />} />
              <Route path="preposicions" element={<PrepositionsHome />} />
              <Route path="preposicions/prova" element={<PrepositionsTest />} />
              <Route path="preposicions/tradueix" element={<PrepositionsTranslate />} />
              <Route path="preposicions/calaix" element={<EnglishDrawer key="prepositions" />} />
              <Route path="preposicions/documents" element={<StudyDocumentsPage key="prepositions" area="prepositions" />} />
              <Route path="preposicions/glossari" element={<GlossaryPage key="prepositions" section="prepositions" />} />
              <Route path="preposicions/:number" element={<PrepositionsSection key="apartat" />} />
            </Route>
            <Route path="phrasal" element={<EnglishLayout />}>
              <Route index element={<PhrasalHome />} />
              <Route path="tria" element={<PhrasalSort />} />
              <Route path="practicar" element={<PhrasalPractice />} />
              <Route path="llista" element={<PhrasalList />} />
              <Route path="particules" element={<PhrasalParticles />} />
              <Route path="conversa" element={<PhrasalTalk />} />
              <Route path="calaix" element={<EnglishDrawer key="phrasal" />} />
              <Route path="documents" element={<StudyDocumentsPage key="phrasal" area="phrasal" />} />
              <Route path="glossari" element={<GlossaryPage key="phrasal" section="phrasal" />} />
            </Route>
            <Route path="seguretat" element={<Navigate to="/gestio/seguretat" replace />} />
            <Route path="gestio" element={<GestioLayout />}>
              <Route index element={<Navigate to="hub" replace />} />
              <Route path="hub" element={<HubPage />} />
              <Route path="usuaris" element={<UsersPage />} />
              <Route path="general" element={<GeneralPage />} />
              <Route path="costos" element={<CostsPage />} />
              <Route path="versos" element={<VersesPage />} />
              <Route path="seguretat" element={<SecurityPage />} />
            </Route>
            <Route path="hub" element={<Navigate to="/gestio/hub" replace />} />
            <Route path="usuaris" element={<Navigate to="/gestio/usuaris" replace />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </>
  );
}
