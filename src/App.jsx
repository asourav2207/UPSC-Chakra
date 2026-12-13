import React, { useState, useEffect, useMemo } from 'react';
import {
  LayoutDashboard,
  BookOpen,
  Database,
  Settings,
  Plus,
  Menu,
  X,
  Bell,
  Newspaper,
  MessageSquareText,
  Landmark,
  RefreshCw,
  Bot,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import syllabusData from './data/syllabus.json';
import toppersData from './data/toppers.json';
import roadmapPreviewData from './data/roadmap_preview.json';
import currentAffairsData from './data/current_affairs.json';
import {
  STORAGE_KEY,
  defaultState,
  todayIST,
  shiftDate,
  fmtDate,
  loadState,
  rebalanceTasks,
  computeMicroTopicCoverage,
} from './utils/scheduler';
import ChakraCrest from './components/ChakraCrest';
import AuthScreen from './components/AuthScreen';
import StudyDesk from './components/StudyDesk';
import RoadmapView from './components/RoadmapView';
import StudyPlanner from './components/StudyPlanner';
import SyllabusMatrix from './components/SyllabusMatrix';
import TopperPlaybook from './components/TopperPlaybook';
import SarrthiCatalogue from './components/SarrthiCatalogue';
import OfflineSyncHub from './components/OfflineSyncHub';
import QuestionBank from './components/QuestionBank';
import AnswerStudio from './components/AnswerStudio';
import InsightsPredictor from './components/InsightsPredictor';
import PaperArchive from './components/PaperArchive';
import TopicDiscussionHub from './components/TopicDiscussionHub';
import CurrentAffairsHub from './components/CurrentAffairsHub';
import HistoryOptionalHub from './components/HistoryOptionalHub';
import SourceInsightModal from './components/SourceInsightModal';
import KrishnaAssistant from './components/KrishnaAssistant';
import { runKrishnaCommand } from './utils/krishnaAgent';
import {
  buildModuleCatalog,
  generateCustomRoadmap,
  normalizePlannerConfig,
} from './utils/modulePlanner';
import {
  TaskModal,
  RebalanceModal,
  SettingsModal,
  SpacedRevisionModal,
  AttemptModal,
} from './components/Modals';

// Clean, uncluttered 6-tab primary architecture
const NAV_ITEMS = [
  { id: 'Desk', label: 'Today & Hourly Plan', icon: LayoutDashboard, group: 'Daily Execution' },
  { id: 'CurrentAffairs', label: 'Current Affairs & MCQs', icon: Newspaper, group: 'Daily Execution' },
  { id: 'Discussion', label: 'Topic Discussion Hub', icon: MessageSquareText, group: 'Knowledge & Strategy' },
  { id: 'Syllabus', label: 'Syllabus, Courses & Vault', icon: BookOpen, group: 'Knowledge & Strategy' },
  { id: 'Practice', label: 'PYQs & Mains Studio', icon: Database, group: 'Practice & Optional' },
  { id: 'HistoryOpt', label: 'History Optional Hub', icon: Landmark, group: 'Practice & Optional' },
];

export default function App() {
  const [authChecking, setAuthChecking] = useState(true);
  const [authUser, setAuthUser] = useState(null);
  const [state, setState] = useState(loadState);
  const [page, setPage] = useState('Desk');
  const [deskTab, setDeskTab] = useState('today'); // 'today' | 'roadmap' | 'planner'
  const [syllabusTab, setSyllabusTab] = useState('matrix'); // 'matrix' | 'toppers' | 'sarrthi' | 'sync'
  const [practiceTab, setPracticeTab] = useState('pyqs'); // 'pyqs' | 'studio' | 'insights' | 'papers'

  const [day, setDay] = useState(todayIST);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toast, setToast] = useState('');

  // Code-split lazy datasets ($0 static CDN edge delivery without bloating initial index.js)
  const [questions, setQuestions] = useState(null);
  const [sarrthi, setSarrthi] = useState(null);
  const [papers, setPapers] = useState(null);
  const [referenceBooksData, setReferenceBooksData] = useState(null);
  const [roadmapFullData, setRoadmapFullData] = useState(null);
  const [topicDiscussionsData, setTopicDiscussionsData] = useState(null);
  const [historyOptionalData, setHistoryOptionalData] = useState(null);
  const [vivekMcqsData, setVivekMcqsData] = useState(null);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [topperCopiesAnalysis, setTopperCopiesAnalysis] = useState(null);
  const [caLiveData, setCaLiveData] = useState(currentAffairsData);

  const [pyqInitialPaper, setPyqInitialPaper] = useState('All');
  const [pyqInitialMt, setPyqInitialMt] = useState('All');
  const [sarrthiInitialSubj, setSarrthiInitialSubj] = useState('All');
  const [discussionTopicId, setDiscussionTopicId] = useState('');
  const [studioPrompt, setStudioPrompt] = useState(null);
  const [offlineIndex, setOfflineIndex] = useState({ counts: {}, totalFiles: 1343, items: [] });

  const [taskModal, setTaskModal] = useState(null);
  const [rebalanceDate, setRebalanceDate] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [revisionOpen, setRevisionOpen] = useState(false);
  const [attemptQ, setAttemptQ] = useState(null);
  const [activeSource, setActiveSource] = useState(null);
  const [krishnaOpen, setKrishnaOpen] = useState(false);
  const [krishnaPrompt, setKrishnaPrompt] = useState('');

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4500);
  };

  const authHeaders = () => {
    const t = localStorage.getItem('upsc.chakra.auth_token');
    return t ? { Authorization: `Bearer ${t}` } : {};
  };

  const applyUserSession = async (user) => {
    setAuthUser(user);
    const userStorageKey = `${STORAGE_KEY}.${user.id}`;
    let initial = null;
    try {
      const raw = localStorage.getItem(userStorageKey);
      if (raw) initial = { ...defaultState, ...JSON.parse(raw) };
    } catch {}
    if (!initial) {
      initial = loadState();
    }
    const mergedWithProfile = {
      ...initial,
      homeConfig: {
        ...(initial.homeConfig || {}),
        ...(user.profile || {}),
      },
    };
    setState(mergedWithProfile);

    try {
      const pRes = await fetch('/api/progress', { headers: authHeaders() });
      if (pRes.ok) {
        const pJson = await pRes.json();
        if (pJson?.state && Object.keys(pJson.state).length > 0) {
          setState((prev) => ({
            ...prev,
            ...pJson.state,
            homeConfig: { ...(pJson.state.homeConfig || {}), ...(user.profile || {}) },
          }));
        }
      }
    } catch {}
  };

  // Verify encrypted JWT session on boot
  useEffect(() => {
    let mounted = true;
    fetch('/api/auth/me', { headers: authHeaders() })
      .then((r) => (r.ok ? r.json() : null))
      .then(async (json) => {
        if (!mounted) return;
        if (json?.authenticated && json?.user) {
          await applyUserSession(json.user);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setAuthChecking(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Persist state per authenticated user
  useEffect(() => {
    if (!authUser?.id) return undefined;
    localStorage.setItem(`${STORAGE_KEY}.${authUser.id}`, JSON.stringify(state));
    const t = setTimeout(() => {
      fetch('/api/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ state }),
      }).catch(() => {});
    }, 1200);
    return () => clearTimeout(t);
  }, [state, authUser?.id]);

  // Core Home Datasets lazy-loaded immediately after mount (~2 separate cached chunks)
  useEffect(() => {
    import('./data/sarrthi.json').then((m) => setSarrthi(m.default));
    import('./data/reference_books.json').then((m) => setReferenceBooksData(m.default));
  }, []);

  // On-demand feature chunk loader (downloads heavy datasets strictly when user opens that module!)
  useEffect(() => {
    if (page === 'Desk' && deskTab === 'roadmap' && !roadmapFullData) {
      import('./data/roadmap.json').then((m) => setRoadmapFullData(m.default));
    }
    if ((page === 'Desk' && deskTab === 'roadmap') || (page === 'Practice' && practiceTab === 'pyqs')) {
      if (!vivekMcqsData) import('./data/vivek_singh_mcqs.json').then((m) => setVivekMcqsData(m.default));
    }
    if (page === 'Discussion' || (page === 'Practice' && practiceTab === 'pyqs') || krishnaOpen) {
      if (!topicDiscussionsData) import('./data/topic_discussions.json').then((m) => setTopicDiscussionsData(m.default));
    }
    if (page === 'Practice' || krishnaOpen) {
      if (!questions) import('./data/questions.json').then((m) => setQuestions(m.default));
      if (!papers) import('./data/papers.json').then((m) => setPapers(m.default));
      if (!analyticsData && practiceTab === 'insights') import('./data/pyq_analytics.json').then((m) => setAnalyticsData(m.default));
      if (!topperCopiesAnalysis && practiceTab === 'studio') import('./data/topper_copies_analysis.json').then((m) => setTopperCopiesAnalysis(m.default));
    }
    if (page === 'HistoryOpt' || krishnaOpen) {
      if (!historyOptionalData) import('./data/history_optional.json').then((m) => setHistoryOptionalData(m.default));
    }
    if ((page === 'Syllabus' && syllabusTab === 'sync') || krishnaOpen) {
      if (!offlineIndex?.items?.length) import('./data/offline_library.json').then((m) => setOfflineIndex(m.default));
    }
  }, [page, deskTab, syllabusTab, practiceTab, krishnaOpen, roadmapFullData, vivekMcqsData, topicDiscussionsData, questions, papers, analyticsData, topperCopiesAnalysis, historyOptionalData, offlineIndex]);

  // 15-second IST study block reminder checker
  useEffect(() => {
    const seen = new Set();
    const timer = setInterval(() => {
      const nowIST = new Intl.DateTimeFormat('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Kolkata',
      }).format(new Date());
      const tdy = todayIST();
      for (const t of state.tasks) {
        if (!t.done && t.date === tdy && t.time === nowIST && !seen.has(t.id + tdy + nowIST)) {
          seen.add(t.id + tdy + nowIST);
          notify(`IST Study Reminder: ${t.title}`);
        }
      }
    }, 15000);
    return () => clearInterval(timer);
  }, [state.tasks]);

  const handleSaveTask = (taskData) => {
    setState((prev) => {
      if (taskData.id) {
        return {
          ...prev,
          tasks: prev.tasks.map((t) =>
            t.id === taskData.id ? { ...t, ...taskData, conflict: false } : t
          ),
        };
      }
      return {
        ...prev,
        tasks: [
          ...prev.tasks,
          {
            ...taskData,
            id: crypto.randomUUID(),
            first: taskData.date,
            done: false,
            conflict: false,
          },
        ],
      };
    });
    notify('Study block saved to your desk');
  };

  const handleDeleteTask = (id) => {
    setState((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
    notify('Study block removed');
  };

  const handleToggleTask = (id) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
    }));
  };

  const handleRebalance = (date, newMinutes, mtgRange) => {
    const { nextState, conflicts, movedCount } = rebalanceTasks(state, date, newMinutes, mtgRange);
    setState(nextState);
    if (conflicts > 0) {
      notify(`Transferred ${movedCount} block(s); ${conflicts} hit your ${state.cap}d carry-over limit and need rescoping.`);
    } else {
      notify(`Schedule rebalanced cleanly (${movedCount} block(s) shifted within capacity).`);
    }
  };

  const handleBuildTopperWeek = (startDate) => {
    const blocks = [
      'Polity • Laxmikanth Parliament & FRs + 5 PYQs',
      'Economy • RBI Monetary Tools & Budget + Lecture Review',
      'Geography • Monsoon & Mapping Mangalwar Drill',
      'Mains GS • Write 2 Timed Answers (150w/250w) + Review',
      'CSAT • Timed 30m Number System & RC Inference Set',
      'Current Affairs • The Shortlist PRO + Static Linking',
      'Sunday Loop • Active Recall Revision & Mistake Log',
    ];
    let added = 0;
    setState((prev) => {
      const next = [...prev.tasks];
      blocks.forEach((title, i) => {
        const d = shiftDate(startDate, i);
        const ref = `topperweek:${d}:${i}`;
        if (!next.some((t) => t.ref === ref)) {
          next.push({
            id: crypto.randomUUID(),
            title,
            date: d,
            first: d,
            due: shiftDate(d, prev.cap),
            time: prev.time || '08:00',
            min: 60,
            ref,
            done: false,
          });
          added++;
        }
      });
      return { ...prev, tasks: next };
    });
    notify(`Added ${added} Topper-aligned study blocks across 7 days`);
  };

  const handleScheduleBatchItem = (d, idx, name) => {
    const today = todayIST();
    const targetD = d < today ? today : d;
    setTaskModal({
      title: name,
      date: targetD,
      due: shiftDate(targetD, state.cap),
      min: 90,
      time: state.time || '08:00',
      ref: `schedule:${d}:${idx}`,
    });
  };

  const handleAddSpacedRevision = (title, firstDate, min) => {
    setState((prev) => {
      const added = [1, 7, 21].map((offset) => {
        const d = shiftDate(firstDate, offset);
        return {
          id: crypto.randomUUID(),
          title: `Recall (Day +${offset}): ${title}`,
          date: d,
          first: d,
          due: shiftDate(d, prev.cap),
          time: prev.time || '08:00',
          min,
          ref: `rev:${firstDate}:${offset}`,
          done: false,
        };
      });
      return { ...prev, tasks: [...prev.tasks, ...added] };
    });
    notify('Scheduled 1-7-21 spaced recall sessions');
  };

  const handleToggleMicroTopic = (id) => {
    setState((prev) => ({
      ...prev,
      masteredMicroTopics: prev.masteredMicroTopics.includes(id)
        ? prev.masteredMicroTopics.filter((x) => x !== id)
        : [...prev.masteredMicroTopics, id],
    }));
  };

  const handleToggleOfficial = (idx) => {
    setState((prev) => ({
      ...prev,
      masteredOfficial: prev.masteredOfficial.includes(idx)
        ? prev.masteredOfficial.filter((x) => x !== idx)
        : [...prev.masteredOfficial, idx],
    }));
  };

  const handleToggleSarrthiItem = (k) => {
    setState((prev) => ({
      ...prev,
      completedSarrthi: prev.completedSarrthi.includes(k)
        ? prev.completedSarrthi.filter((x) => x !== k)
        : [...prev.completedSarrthi, k],
    }));
  };

  const handleSaveAttempt = (qid, rating) => {
    setState((prev) => ({
      ...prev,
      attempts: { ...(prev.attempts || {}), [qid]: rating },
      history: [...(prev.history || []), { id: qid, date: todayIST(), rating }],
    }));
    notify(`Logged PYQ attempt as "${rating}"`);
  };

  const handleToggleRoadmapSlot = (slotId) => {
    setState((prev) => ({
      ...prev,
      roadmapDone: { ...(prev.roadmapDone || {}), [slotId]: !prev.roadmapDone?.[slotId] },
    }));
  };

  const handleTransferMissedDay = (rmDay) => {
    const today = todayIST();
    const pending = (rmDay.slots || []).filter((s) => !state.roadmapDone?.[s.slotId]);
    if (!pending.length) {
      notify('All hourly blocks for this day are already completed.');
      return;
    }
    setState((prev) => {
      const next = [...prev.tasks];
      for (const s of pending) {
        const ref = `roadmap:${s.slotId}`;
        if (!next.some((t) => t.ref === ref)) {
          next.push({
            id: crypto.randomUUID(),
            title: `${s.subject} · ${s.title}`,
            date: today,
            first: rmDay.date,
            due: shiftDate(today, prev.cap),
            time: prev.time || '08:00',
            min: s.durationMin || 60,
            ref,
            done: false,
          });
        }
      }
      return { ...prev, tasks: next };
    });
    notify(`Transferred ${pending.length} incomplete Day ${rmDay.dayNum} slot(s) into Weekly Planner.`);
  };

  const handleTogglePillar = (key) => {
    setState((prev) => ({
      ...prev,
      pillarDone: { ...(prev.pillarDone || {}), [key]: !prev.pillarDone?.[key] },
    }));
  };

  const handleToggleHistPillar = (key) => {
    setState((prev) => ({
      ...prev,
      histPillarDone: { ...(prev.histPillarDone || {}), [key]: !prev.histPillarDone?.[key] },
    }));
  };

  const handleToggleCaRead = (caId, mtId) => {
    setState((prev) => {
      const nextRead = { ...(prev.caRead || {}), [caId]: !prev.caRead?.[caId] };
      const nextPillar = { ...(prev.pillarDone || {}) };
      if (mtId && nextRead[caId]) {
        nextPillar[`${mtId}:practice`] = true;
      }
      return { ...prev, caRead: nextRead, pillarDone: nextPillar };
    });
  };

  const handleSelectMcqOption = (qid, optKey) => {
    setState((prev) => ({
      ...prev,
      mcqSelections: { ...(prev.mcqSelections || {}), [qid]: optKey },
    }));
  };

  const handleSaveMainsDraft = (draft) => {
    setState((prev) => ({
      ...prev,
      mainsDrafts: [draft, ...(prev.mainsDrafts || [])].slice(0, 40),
    }));
    notify(`Saved ${draft.subject} draft (${draft.score}/10 band, ${draft.words} words)`);
  };

  // Cross-workspace smart navigation helpers (maps legacy page names seamlessly)
  const navigate = (targetPage) => {
    if (targetPage === 'Roadmap') { setPage('Desk'); setDeskTab('roadmap'); }
    else if (targetPage === 'Planner') { setPage('Desk'); setDeskTab('planner'); }
    else if (targetPage === 'Toppers') { setPage('Syllabus'); setSyllabusTab('toppers'); }
    else if (targetPage === 'Sarrthi') { setPage('Syllabus'); setSyllabusTab('sarrthi'); }
    else if (targetPage === 'Sync') { setPage('Syllabus'); setSyllabusTab('sync'); }
    else if (targetPage === 'PYQs') { setPage('Practice'); setPracticeTab('pyqs'); }
    else if (targetPage === 'Studio') { setPage('Practice'); setPracticeTab('studio'); }
    else if (targetPage === 'Insights') { setPage('Practice'); setPracticeTab('insights'); }
    else if (targetPage === 'Papers') { setPage('Practice'); setPracticeTab('papers'); }
    else setPage(targetPage);
    setMobileNavOpen(false);
    window.scrollTo(0, 0);
  };

  const openDrillPyqs = (paper, mtId) => {
    setPyqInitialPaper(paper || 'All');
    setPyqInitialMt(mtId || 'All');
    navigate('PYQs');
  };

  const openSarrthiSubject = (subj) => {
    setSarrthiInitialSubj(subj || 'All');
    navigate('Sarrthi');
  };

  const openDiscussion = (mtId) => {
    setDiscussionTopicId(mtId || '');
    navigate('Discussion');
  };

  const moduleCatalog = useMemo(
    () => buildModuleCatalog(sarrthi, referenceBooksData, syllabusData),
    [sarrthi, referenceBooksData]
  );

  const plannerConfig = useMemo(
    () => normalizePlannerConfig(state.plannerConfig, moduleCatalog),
    [state.plannerConfig, moduleCatalog]
  );

  const activeRoadmap = useMemo(() => {
    if (!sarrthi || !referenceBooksData) return roadmapFullData || roadmapPreviewData;
    return generateCustomRoadmap(plannerConfig, moduleCatalog, syllabusData, topicDiscussionsData, vivekMcqsData);
  }, [sarrthi, referenceBooksData, roadmapFullData, plannerConfig, moduleCatalog, topicDiscussionsData, vivekMcqsData]);

  const handleUpdatePlannerConfig = (nextCfg) => {
    const safeCfg = normalizePlannerConfig(nextCfg, moduleCatalog);
    setState((prev) => ({ ...prev, plannerConfig: safeCfg }));
    notify(`Planner updated: ${safeCfg.activeModules.join(' + ')} (≤2 parallel modules)`);
  };

  const handleUpdateHomeConfig = (upd) => {
    setState((prev) => {
      const nextHome = { ...(prev.homeConfig || {}), ...upd };
      if (authUser?.id) {
        fetch('/api/auth/profile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeaders() },
          body: JSON.stringify({ profile: nextHome }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((j) => {
            if (j?.user) setAuthUser(j.user);
          })
          .catch(() => {});
      }
      return { ...prev, homeConfig: nextHome };
    });
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', headers: authHeaders() }).catch(() => {});
    localStorage.removeItem('upsc.chakra.auth_token');
    setAuthUser(null);
  };

  const handleLogFocusMinutes = (mins) => {
    const today = todayIST();
    setState((prev) => {
      const prevStreak = prev.studyStreak || { count: 1, lastDate: today, focusMinutesToday: 0, focusDate: today };
      const sameDay = prevStreak.focusDate === today;
      const prevDay = shiftDate(today, -1);
      const nextCount = sameDay ? prevStreak.count : prevStreak.lastDate === prevDay ? prevStreak.count + 1 : 1;
      return {
        ...prev,
        studyStreak: {
          count: nextCount,
          lastDate: today,
          focusDate: today,
          focusMinutesToday: (sameDay ? Number(prevStreak.focusMinutesToday || 0) : 0) + Number(mins || 0),
        },
      };
    });
    notify(`Logged +${mins}m Deep-Work Sprint! Keep building momentum.`);
  };

  const openKrishna = (prompt = '') => {
    setKrishnaPrompt(prompt || '');
    setKrishnaOpen(true);
  };

  const handleRunKrishnaPrompt = (promptText) =>
    runKrishnaCommand(promptText, {
      day,
      state,
      syllabus: syllabusData,
      sarrthi,
      referenceBooks: referenceBooksData,
      activeRoadmap,
      moduleCatalog,
      topicDiscussions: topicDiscussionsData,
      historyOptional: historyOptionalData,
      vivekMcqs: vivekMcqsData,
      caLiveData,
      questions,
      actions: {
        navigate,
        updatePlannerConfig: handleUpdatePlannerConfig,
        updateHomeConfig: handleUpdateHomeConfig,
        saveTask: handleSaveTask,
        rebalanceDay: (d) => setRebalanceDate(d),
        inspectSource: handleInspectSource,
        openDiscussion,
        drillPyqs: openDrillPyqs,
      },
    });

  const handleInspectSource = (src) => {
    if (!src) return;
    if (typeof src === 'string') {
      const ch = referenceBooksData.chapters.find((c) => c.id === src || c.offlineUrl === src);
      if (ch) {
        setActiveSource(ch);
        return;
      }
      const sr = sarrthi?.items?.find((x) => x.id === src || x.offlinePdf === src);
      if (sr) {
        setActiveSource(sr);
        return;
      }
    }
    setActiveSource(src);
  };

  const handleWriteMainsAnswer = (q) => {
    setStudioPrompt(q);
    navigate('Studio');
  };

  const activeNav = NAV_ITEMS.find((n) => n.id === page);
  const pendingCount = state.tasks.filter((t) => !t.done).length;
  const overallSixPillarPct = Math.round(
    syllabusData.microTopics.reduce((acc, m) => acc + computeMicroTopicCoverage(m, state).overall, 0) /
      Math.max(1, syllabusData.microTopics.length)
  );

  if (authChecking) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: 'linear-gradient(135deg, #0f172a, #312e81)' }}>
        <div style={{ textAlign: 'center', color: '#fff' }}>
          <ChakraCrest size={64} variant="light" />
          <div style={{ marginTop: 14, fontSize: 13.5, color: '#c7d2fe' }}>Verifying encrypted session &amp; personalized desk...</div>
        </div>
      </div>
    );
  }

  if (!authUser) {
    return <AuthScreen onAuthenticated={applyUserSession} />;
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNavOpen ? 'open' : ''}`}>
        <div className="brand-box">
          <ChakraCrest size={38} compact variant="dark" />
          <button
            className="btn btn-ghost btn-sm mobile-menu-btn"
            style={{ marginLeft: 'auto' }}
            onClick={() => setMobileNavOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="nav-scroll">
          {['Daily Execution', 'Knowledge & Strategy', 'Practice & Optional'].map((grp) => (
            <React.Fragment key={grp}>
              <div className="nav-section-label">{grp}</div>
              {NAV_ITEMS.filter((n) => n.group === grp).map((n) => {
                const Icon = n.icon;
                const badge =
                  n.id === 'Desk'
                    ? pendingCount || null
                    : n.id === 'CurrentAffairs'
                    ? caLiveData?.items?.length || 0
                    : n.id === 'Discussion'
                    ? topicDiscussionsData?.topics?.length
                    : n.id === 'Practice'
                    ? questions?.length?.toLocaleString()
                    : n.id === 'HistoryOpt'
                    ? historyOptionalData?.pyqs?.length || 'OPT'
                    : null;
                return (
                  <button
                    key={n.id}
                    className={`nav-btn ${page === n.id ? 'active' : ''}`}
                    onClick={() => navigate(n.id)}
                  >
                    <Icon size={17} />
                    <span>{n.label}</span>
                    {badge !== null && badge !== undefined && <span className="nav-badge">{badge}</span>}
                  </button>
                );
              })}
            </React.Fragment>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="readiness-pill" style={{ background: '#eef2ff', borderColor: '#c7d2fe' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#312e81', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              <ShieldCheck size={14} color="#4f46e5" /> {authUser.displayName}
            </span>
            <button type="button" className="btn btn-ghost btn-sm" style={{ padding: '2px 6px' }} onClick={handleLogout} title="Sign Out">
              <LogOut size={13} />
            </button>
          </div>
          <div className="readiness-pill">
            <span style={{ color: 'var(--muted)' }}>6-Pillar Coverage</span>
            <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--primary)' }}>{overallSixPillarPct}%</strong>
          </div>
          <div className="readiness-pill">
            <span style={{ color: 'var(--muted)' }}>Carry-Over Cap</span>
            <strong style={{ fontFamily: 'var(--font-mono)' }}>{state.cap} days</strong>
          </div>
          <button className="btn" style={{ width: '100%', justifyContent: 'center' }} onClick={() => setSettingsOpen(true)}>
            <Settings size={15} /> Routine Guardrails
          </button>
        </div>
      </aside>

      <div className="main-wrap">
        <header className="topbar">
          <div className="topbar-left">
            <button className="btn btn-ghost btn-sm mobile-menu-btn" onClick={() => setMobileNavOpen(true)}>
              <Menu size={20} />
            </button>
            <div>
              <div className="topbar-crumb">
                {page === 'Desk'
                  ? fmtDate(day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
                  : activeNav?.group}
              </div>
              <div className="topbar-title">{activeNav?.label}</div>
            </div>
          </div>

          <div className="topbar-actions">
            <button
              className="btn btn-sm"
              style={{ background: '#312e81', borderColor: '#312e81', color: '#fde68a' }}
              onClick={() => openKrishna('')}
            >
              <Bot size={14} /> Krishna Agent
            </button>
            <button className="btn btn-sm" onClick={() => navigate('Sync')}>
              <RefreshCw size={14} /> Live Sync &amp; Vault
            </button>
            <button className="btn btn-sm" onClick={() => setRebalanceDate(day)}>
              Busy Day Transfer
            </button>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => setTaskModal({ title: '', date: day, due: shiftDate(day, state.cap), min: 60, time: state.time || '08:00' })}
            >
              <Plus size={15} /> Study Block
            </button>
          </div>
        </header>

        <main className="page-body">
          {/* 1. Today, Hourly Roadmap & Weekly Planner */}
          {page === 'Desk' && (
            <div>
              <div className="subnav-pills">
                <button className={`subnav-pill ${deskTab === 'today' ? 'active' : ''}`} onClick={() => setDeskTab('today')}>
                  Today’s Execution
                </button>
                <button className={`subnav-pill ${deskTab === 'roadmap' ? 'active' : ''}`} onClick={() => setDeskTab('roadmap')}>
                  Topper Hourly Roadmap ({activeRoadmap.totalDays}d · ≤2 Parallel Modules)
                </button>
                <button className={`subnav-pill ${deskTab === 'planner' ? 'active' : ''}`} onClick={() => setDeskTab('planner')}>
                  Weekly Planner &amp; Backlog
                </button>
              </div>

              {deskTab === 'today' && (
                <StudyDesk
                  day={day}
                  setDay={setDay}
                  state={state}
                  authUser={authUser}
                  sarrthi={sarrthi}
                  syllabus={syllabusData}
                  roadmap={activeRoadmap}
                  referenceBooks={referenceBooksData}
                  vivekMcqs={vivekMcqsData}
                  questionsCount={questions?.length || 5220}
                  onToggleTask={handleToggleTask}
                  onOpenTaskModal={(t) => setTaskModal(t)}
                  onOpenRebalance={(d) => setRebalanceDate(d)}
                  onNavigate={navigate}
                  onScheduleBatchItem={handleScheduleBatchItem}
                  onInspectSource={handleInspectSource}
                  onJumpToPyq={(mtId) => openDrillPyqs('All', mtId)}
                  onUpdateHomeConfig={handleUpdateHomeConfig}
                  onLogFocusMinutes={handleLogFocusMinutes}
                  onOpenKrishna={openKrishna}
                />
              )}

              {deskTab === 'roadmap' && (
                <RoadmapView
                  roadmap={activeRoadmap}
                  catalog={moduleCatalog}
                  plannerConfig={plannerConfig}
                  onUpdatePlannerConfig={handleUpdatePlannerConfig}
                  state={state}
                  onToggleSlot={handleToggleRoadmapSlot}
                  onJumpToPyq={(mtId) => openDrillPyqs('All', mtId)}
                  onTransferMissedDay={handleTransferMissedDay}
                  onInspectSource={handleInspectSource}
                />
              )}

              {deskTab === 'planner' && (
                <StudyPlanner
                  day={day}
                  state={state}
                  sarrthi={sarrthi}
                  onToggleTask={handleToggleTask}
                  onOpenTaskModal={(t) => setTaskModal(t)}
                  onOpenRebalance={(d) => setRebalanceDate(d)}
                  onOpenRevisionModal={() => setRevisionOpen(true)}
                  onBuildTopperWeek={handleBuildTopperWeek}
                  onScheduleBatchItem={handleScheduleBatchItem}
                  onImportBackup={(b) => {
                    setState((prev) => ({ ...prev, ...b }));
                    notify('Restored study state from backup');
                  }}
                />
              )}
            </div>
          )}

          {/* 2. Current Affairs & Prospective MCQs */}
          {page === 'CurrentAffairs' && (
            <CurrentAffairsHub
              caData={caLiveData}
              state={state}
              onToggleCaRead={handleToggleCaRead}
              onSelectCaMcq={handleSelectMcqOption}
              onRefreshCa={setCaLiveData}
              onOpenTopicDiscussion={openDiscussion}
              notify={notify}
            />
          )}

          {/* 3. Topic Discussion Hub */}
          {page === 'Discussion' && (
            topicDiscussionsData ? (
              <TopicDiscussionHub
                discussions={topicDiscussionsData}
                referenceBooks={referenceBooksData}
                initialTopicId={discussionTopicId}
                onDrillPyqs={openDrillPyqs}
                onInspectSource={handleInspectSource}
              />
            ) : (
              <div className="card">Loading 42 360° Syllabus Topic Discussions...</div>
            )
          )}

          {/* 4. Syllabus, Topper Playbook, Sarrthi & Live Sync */}
          {page === 'Syllabus' && (
            <div>
              <div className="subnav-pills">
                <button className={`subnav-pill ${syllabusTab === 'matrix' ? 'active' : ''}`} onClick={() => setSyllabusTab('matrix')}>
                  Syllabus &amp; 6-Pillar Matrix
                </button>
                <button className={`subnav-pill ${syllabusTab === 'toppers' ? 'active' : ''}`} onClick={() => setSyllabusTab('toppers')}>
                  Topper Strategy Playbook
                </button>
                <button className={`subnav-pill ${syllabusTab === 'sarrthi' ? 'active' : ''}`} onClick={() => setSyllabusTab('sarrthi')}>
                  Course 360° Catalogue ({sarrthi?.items?.length || 914})
                </button>
                <button className={`subnav-pill ${syllabusTab === 'sync' ? 'active' : ''}`} onClick={() => setSyllabusTab('sync')}>
                  Live Sync &amp; Offline Vault ({offlineIndex?.totalFiles || 0})
                </button>
              </div>

              {syllabusTab === 'matrix' && (
                referenceBooksData ? (
                  <SyllabusMatrix
                    syllabus={syllabusData}
                    referenceBooks={referenceBooksData}
                    state={state}
                    onToggleMicroTopic={handleToggleMicroTopic}
                    onToggleOfficial={handleToggleOfficial}
                    onTogglePillar={handleTogglePillar}
                    onOpenDiscussion={openDiscussion}
                    onInspectSource={handleInspectSource}
                    onSchedule={(title, ref) =>
                      setTaskModal({ title, date: day, due: shiftDate(day, state.cap), min: 60, time: state.time || '08:00', ref })
                    }
                    onDrillPyqs={openDrillPyqs}
                    onOpenSarrthiSubject={openSarrthiSubject}
                  />
                ) : (
                  <div className="card">Loading 541 split reference chapters &amp; 6-pillar matrix...</div>
                )
              )}

              {syllabusTab === 'toppers' && (
                <TopperPlaybook
                  toppers={toppersData}
                  onOpenRevisionModal={() => setRevisionOpen(true)}
                  onSchedule={(title, ref) =>
                    setTaskModal({ title, date: day, due: shiftDate(day, state.cap), min: 60, time: state.time || '08:00', ref })
                  }
                />
              )}

              {syllabusTab === 'sarrthi' && (
                sarrthi ? (
                  <SarrthiCatalogue
                    sarrthi={sarrthi}
                    referenceBooks={referenceBooksData}
                    state={state}
                    initialSubject={sarrthiInitialSubj}
                    onToggleSarrthiItem={handleToggleSarrthiItem}
                    onInspectSource={handleInspectSource}
                    onSchedule={(title, ref) =>
                      setTaskModal({ title, date: day, due: shiftDate(day, state.cap), min: 90, time: state.time || '08:00', ref })
                    }
                    onDrillPyqs={openDrillPyqs}
                  />
                ) : (
                  <div className="card">Loading 914 aligned course modules...</div>
                )
              )}

              {syllabusTab === 'sync' && (
                <OfflineSyncHub
                  offlineIndex={offlineIndex}
                  referenceBooks={referenceBooksData}
                  sarrthi={sarrthi}
                  onRefreshOffline={setOfflineIndex}
                  onSarrthiUpdated={setSarrthi}
                  onInspectSource={handleInspectSource}
                  notify={notify}
                />
              )}
            </div>
          )}

          {/* 5. PYQ Bank, Mains QCA Studio, Predictor & Official Papers */}
          {page === 'Practice' && (
            <div>
              <div className="subnav-pills">
                <button className={`subnav-pill ${practiceTab === 'pyqs' ? 'active' : ''}`} onClick={() => setPracticeTab('pyqs')}>
                  30-Yr PYQ Test Bank ({questions?.length?.toLocaleString() || '5,220'})
                </button>
                <button className={`subnav-pill ${practiceTab === 'studio' ? 'active' : ''}`} onClick={() => setPracticeTab('studio')}>
                  Mains QCA &amp; Topper Copies
                </button>
                <button className={`subnav-pill ${practiceTab === 'insights' ? 'active' : ''}`} onClick={() => setPracticeTab('insights')}>
                  2027 Predictor &amp; Trends
                </button>
                <button className={`subnav-pill ${practiceTab === 'papers' ? 'active' : ''}`} onClick={() => setPracticeTab('papers')}>
                  Official Paper Archive
                </button>
              </div>

              {practiceTab === 'pyqs' && (
                questions && papers ? (
                  <QuestionBank
                    questions={questions}
                    vivekMcqs={vivekMcqsData}
                    papers={papers}
                    syllabus={syllabusData}
                    topicDiscussions={topicDiscussionsData}
                    state={state}
                    initialPaper={pyqInitialPaper}
                    initialMicroTopic={pyqInitialMt}
                    onOpenAttempt={(q) => setAttemptQ(q)}
                    onSelectMcqOption={handleSelectMcqOption}
                    onWriteMainsAnswer={handleWriteMainsAnswer}
                    onOpenDiscussion={openDiscussion}
                    onInspectSource={handleInspectSource}
                    onSchedule={(title, ref) =>
                      setTaskModal({ title, date: day, due: shiftDate(day, state.cap), min: 30, time: state.time || '08:00', ref })
                    }
                  />
                ) : (
                  <div className="card">Loading 5,220 classified UPSC PYQs (1997–2026)...</div>
                )
              )}

              {practiceTab === 'studio' && (
                topperCopiesAnalysis ? (
                  <AnswerStudio
                    analysis={topperCopiesAnalysis}
                    questions={questions || []}
                    state={state}
                    initialPrompt={studioPrompt}
                    onSaveDraft={handleSaveMainsDraft}
                  />
                ) : (
                  <div className="card">Loading 52 evaluated topper booklets &amp; QCA rubric...</div>
                )
              )}

              {practiceTab === 'insights' && (
                questions && analyticsData ? (
                  <InsightsPredictor
                    analytics={analyticsData}
                    questions={questions}
                    state={state}
                    onSchedule={(title, ref) =>
                      setTaskModal({ title, date: day, due: shiftDate(day, state.cap), min: 45, time: state.time || '08:00', ref })
                    }
                    onDrillPyqs={openDrillPyqs}
                  />
                ) : (
                  <div className="card">Loading 30-year progression &amp; 2027 forecast engine...</div>
                )
              )}

              {practiceTab === 'papers' && (
                papers ? (
                  <PaperArchive
                    papers={papers}
                    onSchedule={(title, ref) =>
                      setTaskModal({ title, date: day, due: shiftDate(day, state.cap), min: 120, time: state.time || '08:00', ref })
                    }
                  />
                ) : (
                  <div className="card">Loading 1,236 official UPSC paper records...</div>
                )
              )}
            </div>
          )}

          {/* 6. History Optional Hub */}
          {page === 'HistoryOpt' && (
            historyOptionalData ? (
              <HistoryOptionalHub
                historyData={historyOptionalData}
                referenceBooks={referenceBooksData}
                sarrthi={sarrthi}
                state={state}
                onToggleHistPillar={handleToggleHistPillar}
                onInspectSource={handleInspectSource}
                onDrillPyqs={openDrillPyqs}
              />
            ) : (
              <div className="card">Loading History Optional 360° Hub (390 PYQs, 22 Topper Notebooks, 90 SelfStudy Briefs)...</div>
            )
          )}
        </main>
      </div>

      {/* Modals */}
      {taskModal && (
        <TaskModal
          initial={taskModal}
          day={day}
          state={state}
          onSave={handleSaveTask}
          onDelete={handleDeleteTask}
          onClose={() => setTaskModal(null)}
        />
      )}

      {rebalanceDate && (
        <RebalanceModal
          day={rebalanceDate}
          state={state}
          onRebalance={handleRebalance}
          onClose={() => setRebalanceDate(null)}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          state={state}
          onSave={(upd) => {
            setState((prev) => ({ ...prev, ...upd }));
            notify('Routine & carry-over guardrails updated');
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {revisionOpen && (
        <SpacedRevisionModal
          day={day}
          onAddSeries={handleAddSpacedRevision}
          onClose={() => setRevisionOpen(false)}
        />
      )}

      {attemptQ && (
        <AttemptModal
          question={attemptQ}
          currentRating={state.attempts?.[attemptQ.id]}
          onSave={handleSaveAttempt}
          onClose={() => setAttemptQ(null)}
        />
      )}

      {activeSource && (
        <SourceInsightModal
          source={activeSource}
          onClose={() => setActiveSource(null)}
          onJumpToPyq={(mtId) => openDrillPyqs('All', mtId)}
          onJumpToTopic={openDiscussion}
        />
      )}

      <KrishnaAssistant
        open={krishnaOpen}
        initialPrompt={krishnaPrompt}
        onClose={() => {
          setKrishnaOpen(false);
          setKrishnaPrompt('');
        }}
        onRunPrompt={handleRunKrishnaPrompt}
        onInspectSource={handleInspectSource}
      />

      {!krishnaOpen && (
        <button
          type="button"
          className="krishna-fab"
          onClick={() => openKrishna('')}
          title="Open Krishna Super Agent"
        >
          <Bot size={18} />
          <span>Krishna Assistant</span>
        </button>
      )}

      {toast && (
        <div className="toast" role="status">
          <Bell size={16} color="#a5b4fc" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
