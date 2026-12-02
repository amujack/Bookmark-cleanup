export const en = {
  lang: 'en',
  locale: 'en_US',
  home: {
    title: 'Bookmark Cleanup — Swipe to Clean Your Chrome Bookmarks',
    description:
      'A free Chrome and Edge extension that clears bookmarks like a short-video feed. One card at a time, swipe to delete or keep, duplicates detected automatically.',
    eyebrow: 'Free · Chrome & Edge · No account',
    h1: 'Clean up your bookmarks like scrolling short videos.',
    lede:
      'Bookmark Cleanup shows you one saved link at a time. Swipe down to keep it, swipe up to delete it. Duplicate links get flagged automatically, and nothing is written back until you confirm.',
    primaryCta: 'Add to Chrome — Free',
    secondaryCta: 'See how it works',
    trust: ['No account', 'No upload', 'Undo on every swipe'],
    mock: {
      count: '412 / 968',
      title: 'The quiet case for deleting your bookmarks',
      url: 'example.com · Reading',
      actions: ['Delete', 'Move', 'Keep']
    },
    problem: {
      h2: 'Your bookmark bar is a graveyard.',
      p: 'You saved that article to read later. That was 2019. The reason you never clean up is not laziness — the built-in manager makes every single decision expensive.',
      quotes: [
        { b: '2,000+', p: 'bookmarks is normal after a few years of browsing. Nobody reviews a list that long.' },
        { b: '4×', p: 'The same page is often saved in four different folders, and you pay for it in search results.' },
        { b: '15s', p: 'The built-in manager takes about 15 seconds per item: right-click, delete, find folder, paste.' }
      ]
    },
    features: {
      h2: 'Four decisions per card. That is the whole interface.',
      p: 'Every feature exists to shorten the distance between "I saw it" and "it is handled".',
      items: [
        {
          icon: 'swipe',
          h3: 'Swipe to clean',
          p: 'One card, one decision. Scroll down to keep, scroll up to delete. Keyboard and touch gestures work the same way.'
        },
        {
          icon: 'copy',
          h3: 'Duplicate radar',
          p: 'Links are compared after stripping tracking parameters, www and anchors — so utm_source=twitter cannot hide a duplicate.'
        },
        {
          icon: 'grid',
          h3: 'Clean by domain',
          p: 'See your top domains and clear an entire site in one pass. That is how you deal with 300 saved answers from one forum.'
        },
        {
          icon: 'folder',
          h3: 'One-tap recategorize',
          p: 'Move a bookmark to an existing folder or create a new one without leaving the card. No drag-and-drop, no cut and paste.'
        },
        {
          icon: 'shield',
          h3: 'Reversible write-back',
          p: 'A backup is generated first, then the new tree is built in a staging folder. If anything fails, your original bookmarks are untouched.'
        },
        {
          icon: 'lock',
          h3: '100% local',
          p: 'No account, no cloud, no analytics on your bookmarks. The extension has no server to send them to.'
        }
      ]
    },
    how: {
      h2: 'Three steps, one sitting.',
      p: 'Most people finish a first pass in about the length of one short video binge. Which is the point.',
      steps: [
        {
          h3: 'Scan or import',
          p: 'Read the bookmarks already in Chrome or Edge, or import an .html export from any other browser.'
        },
        {
          h3: 'Swipe through',
          p: 'Cards arrive in random order so you do not relive your folder structure. Delete, keep, or move — everything is undoable.'
        },
        {
          h3: 'Write back',
          p: 'Download a backup, choose which folders to overwrite, type DELETE, done. Or export an .html file and keep it as an archive.'
        }
      ]
    },
    compare: {
      h2: 'How it differs from the built-in manager',
      p: 'The built-in manager is a file explorer. This is a decision feed.',
      head: ['', 'Chrome bookmark manager', 'Bookmark Cleanup'],
      rows: [
        ['Review style', 'Tree list, all at once', 'One card at a time'],
        ['Delete one bookmark', 'Right-click → Delete', 'Swipe up, or one key'],
        ['Move to a folder', 'Cut, navigate, paste', 'One tap'],
        ['Duplicate detection', 'None', 'Automatic, ignores tracking parameters'],
        ['Clear a whole domain', 'No', 'Yes'],
        ['Undo', 'No', '30 steps'],
        ['Backup before changes', 'No', 'Generated automatically']
      ]
    },
    install: {
      h2: 'Install it',
      p: 'Same extension in both stores. Manifest V3, Chrome 116+ and Edge 116+.',
      cards: [
        {
          h3: 'Chrome Web Store',
          p: 'Install from the Chrome Web Store and pin the icon to your toolbar.',
          cta: 'Add to Chrome'
        },
        {
          h3: 'Microsoft Edge Add-ons',
          p: 'Identical build, installed from the Edge add-on store.',
          cta: 'Add to Edge'
        },
        {
          h3: 'Download the file',
          p: 'Unzip, open chrome://extensions, enable Developer mode, then Load unpacked.',
          cta: 'Download v1.0.0'
        }
      ],
      note: 'Store listing is being reviewed. Until it is live, the zip works everywhere the stores do.'
    },
    faq: {
      h2: 'Questions people actually ask',
      items: [
        {
          q: 'Is Bookmark Cleanup free?',
          a: 'Yes. Free, no account, no paid tier, no feature locked behind a subscription.'
        },
        {
          q: 'Does cleaning delete my bookmarks permanently?',
          a: 'Not until you write back, and writing back requires typing DELETE. Until then your changes exist only inside the review session, and you can close the tab and lose nothing. A backup file is generated before any write.'
        },
        {
          q: 'Does it work in Microsoft Edge?',
          a: 'Yes. It is the same Manifest V3 build, published to both the Chrome Web Store and Edge Add-ons.'
        },
        {
          q: 'Can I undo a cleanup?',
          a: 'During the review you can undo up to 30 steps with Z. After writing back, restore the JSON snapshot the extension saved — it rebuilds the exact tree you had before.'
        },
        {
          q: 'How are duplicates detected?',
          a: 'Each URL is normalised: hostname lowercased, www removed, tracking parameters (utm_*, fbclid, spm, gclid and others) removed, remaining parameters sorted, anchor dropped, trailing slash trimmed. Two links that normalise to the same string are treated as the same page.'
        },
        {
          q: 'Are my bookmarks uploaded anywhere?',
          a: 'No. There is no server. The optional page preview fetches a page directly from your browser to read its title and cover image, and stores the result locally.'
        },
        {
          q: 'Can I clean bookmarks from another browser?',
          a: 'Yes. Export an .html bookmark file from Firefox or Safari, import it here, review it, then write the result back to Chrome or Edge.'
        },
        {
          q: 'What about mobile bookmarks?',
          a: 'They are excluded by default, because they sync from your phone and rewriting them can reshuffle bookmarks on every signed-in device. You can enable them with an explicit toggle.'
        }
      ]
    },
    companion: {
      h2: 'Clean it up, then give it a better home.',
      p: 'Bookmark Cleanup clears the clutter. mynav.top is a customizable start page and search hub — put the bookmarks you kept where you will actually use them.',
      cta: 'Try mynav.top'
    }
  },

  guideIndex: {
    title: 'Bookmark guides — cleanup, duplicates, organization',
    description:
      'Practical guides on cleaning up Chrome bookmarks, removing duplicates, choosing an organization system, and moving bookmarks between browsers.',
    h1: 'Guides',
    lede: 'Four guides, written to be followed rather than skimmed. Each one ends with a routine you can keep.',
    items: [
      { key: 'cleanup', tag: 'Cleanup', title: 'How to clean up Chrome bookmarks', desc: 'Two working methods: the manual way, and the one-card-at-a-time way. Plus how many bookmarks are too many.' },
      { key: 'duplicates', tag: 'Duplicates', title: 'How to remove duplicate bookmarks', desc: 'Why duplicates appear, what actually counts as a duplicate, and how to merge them without losing the copy you wanted.' },
      { key: 'organize', tag: 'Organization', title: 'Bookmark organization that survives', desc: 'Folder depth, naming, and the read-later queue. Systems that stay usable after six months.' },
      { key: 'transfer', tag: 'Migration', title: 'Import and export bookmarks between browsers', desc: 'The Netscape HTML format, what survives a transfer, and what quietly breaks.' }
    ]
  },

  cleanup: {
    title: 'How to Clean Up Chrome Bookmarks (Two Methods That Work)',
    description:
      'A step-by-step guide to cleaning up Chrome bookmarks: the manual Bookmark Manager route, and a faster card-by-card review. Includes how many bookmarks to keep.',
    h1: 'How to clean up Chrome bookmarks',
    summary:
      'To clean up Chrome bookmarks, open the Bookmark Manager with Ctrl+Shift+O, work through one folder at a time, and delete anything you cannot justify in five seconds. If you have more than a few hundred bookmarks, a card-by-card review is faster, because it removes the folder-navigation cost that makes manual cleanup stall.',
    body: `
<p>Chrome's Bookmark Manager is a file explorer. It is good at showing you where things are, and bad at helping you decide what to throw away. That mismatch is why most cleanup attempts end after four minutes: you open the manager, see 1,800 rows, and close it.</p>
<p>This guide covers two methods. The first works when you have a few dozen bookmarks. The second works when you have a few thousand.</p>

<h2>First, find out what you are dealing with</h2>
<p>Open the Bookmark Manager with <code>Ctrl+Shift+O</code> (Windows) or <code>Cmd+Option+B</code> (Mac). The left column lists your folders, and the three-dot menu at the top right has <em>Show bookmarks bar</em> if it is hidden.</p>
<p>Two numbers matter:</p>
<ul>
  <li><strong>Total bookmarks.</strong> Above roughly 500, browsing a list stops being realistic.</li>
  <li><strong>How many folders are empty.</strong> Empty folders are a reliable signal that the structure was abandoned rather than maintained.</li>
</ul>
<p>If both numbers are large, skip to method two. Method one will not finish.</p>

<h2>Method 1: the manual cleanup (under ~200 bookmarks)</h2>
<ol>
  <li><strong>Export first.</strong> Bookmark Manager → three dots → <em>Export bookmarks</em>. You get an HTML file you can re-import later. Never skip this.</li>
  <li><strong>Work folder by folder, not top to bottom.</strong> A folder is a context: "recipes" or "tax". Context makes the keep-or-delete call cheap.</li>
  <li><strong>Use a five-second rule.</strong> If you cannot say why you would open this link again, delete it. "Might be useful" is not a reason — it is the reason you are here.</li>
  <li><strong>Delete the empty folders as you go.</strong> A folder with three links and no purpose is worse than no folder.</li>
  <li><strong>Stop at 30 minutes.</strong> Fatigue produces bad decisions. Whatever is left can wait for the next pass.</li>
</ol>
<p>This is honest work, and it scales badly — every item requires right-click, delete, and a re-orientation in the tree.</p>

<h2>Method 2: card-by-card review (hundreds to thousands)</h2>
<p>The bottleneck in method one is not the deleting. It is that a list forces you to hold your place in a structure while making a judgement. Removing the structure removes most of the cost.</p>
<ol>
  <li><strong>Install Bookmark Cleanup</strong> (Chrome or Edge). It reads your existing bookmarks — nothing is uploaded.</li>
  <li><strong>Look at the checkup screen.</strong> You get total count, folder count, duplicate groups, empty folders, and your top domains. This is also where you find out that one forum accounts for 300 of your bookmarks.</li>
  <li><strong>Merge duplicates first.</strong> One click removes the redundant copies and keeps one — by default the oldest, or the one in the deepest folder if you prefer.</li>
  <li><strong>Start the review.</strong> Cards appear in random order, one at a time, with a live preview of the page. Scroll down to keep, scroll up to delete, press C to move it to a folder.</li>
  <li><strong>Write back.</strong> Download the backup, choose which folders to overwrite, type <code>DELETE</code>, and confirm. Or export an HTML file and keep your browser untouched.</li>
</ol>
<p>The random order is doing real work here. Sorted by folder, you re-read the same context 40 times. Shuffled, each card is judged on its own merits.</p>

<div class="callout"><p><strong>Why random order feels easier:</strong> it turns a planning task ("what should my folder structure be?") into a recognition task ("do I want this?"). Recognition is much cheaper, and it is the same mechanism that makes short-video feeds hard to put down.</p></div>

<h2>How many bookmarks should you keep?</h2>
<p>There is no correct number, but there is a useful test: <strong>if you would not recognise the bookmark when you see it again, it is not serving you.</strong> A collection of 150 links you actually use beats 3,000 you scroll past.</p>
<p>A practical target for most people is 100–400 bookmarks, in fewer than 15 folders. If you land above that, the problem is usually intake, not storage — see the <a href="/guide/bookmark-organization-methods/">organization guide</a>.</p>

<h2>A routine that keeps it from coming back</h2>
<ul>
  <li><strong>Monthly, 5 minutes:</strong> run one review pass. Do not aim for empty; aim for "nothing embarrassing".</li>
  <li><strong>Weekly, 1 minute:</strong> clear the bookmarks bar. It is a queue, not an archive.</li>
  <li><strong>When saving:</strong> ask where it goes <em>before</em> saving. If the answer is "somewhere", do not save it.</li>
</ul>
<p>The second habit matters more than the first. Most bookmark debt is created in the two seconds after pressing Ctrl+D.</p>
`,
    faq: [
      {
        q: 'Where is the Bookmark Manager in Chrome?',
        a: 'Press Ctrl+Shift+O on Windows or Linux, or Cmd+Option+B on Mac. You can also open the three-dot menu → Bookmarks → Bookmark manager.'
      },
      {
        q: 'Does deleting a bookmark delete the website?',
        a: 'No. A bookmark is only a shortcut stored in your browser profile. Deleting it has no effect on the site itself.'
      },
      {
        q: 'Is there a limit on how many bookmarks Chrome can hold?',
        a: 'Chrome does not publish a hard limit, and sync slows down long before you hit one. Practically, performance is not the problem — findability is.'
      }
    ],
    related: ['duplicates', 'organize'],
    cta: {
      h2: 'Try it on your own bookmarks',
      p: 'Free, no account. Your bookmarks stay in the browser.',
      btn: 'Add to Chrome — Free'
    }
  },

  duplicates: {
    title: 'How to Remove Duplicate Bookmarks in Chrome',
    description:
      'Why duplicate bookmarks appear, what actually counts as a duplicate, and three ways to merge them — including which copy to keep when they differ.',
    h1: 'How to remove duplicate bookmarks',
    summary:
      'Chrome has no duplicate detector, so duplicates have to be found by comparing normalised URLs rather than exact strings. Strip tracking parameters, www, anchors and trailing slashes first, then group what is left. Merging keeps one copy per group — normally the oldest, or the one sitting in the most specific folder.',
    body: `
<p>Duplicates do not appear because you were careless. They appear because bookmarking is cheap and sync is invisible: you save a page on your laptop, save it again from a phone two weeks later, then import a backup file that contains both.</p>
<p>Chrome will happily keep all three. Its manager sorts by name, and the three entries often have different titles, so they do not even sit next to each other.</p>

<h2>What actually counts as a duplicate</h2>
<p>Exact string matching finds almost nothing. These four URLs are the same page, and only one pair is byte-identical:</p>
<table>
  <thead><tr><th>URL</th><th>Difference</th></tr></thead>
  <tbody>
    <tr><td><code>https://example.com/post</code></td><td>baseline</td></tr>
    <tr><td><code>https://www.example.com/post</code></td><td>www prefix</td></tr>
    <tr><td><code>https://example.com/post/</code></td><td>trailing slash</td></tr>
    <tr><td><code>https://example.com/post?utm_source=twitter</code></td><td>tracking parameter</td></tr>
    <tr><td><code>https://example.com/post#comments</code></td><td>anchor</td></tr>
  </tbody>
</table>
<p>So the rule is: <strong>normalise first, compare second.</strong> Lowercase the host, drop <code>www</code>, remove known tracking parameters (<code>utm_*</code>, <code>fbclid</code>, <code>gclid</code>, <code>spm</code>, <code>ref</code>, <code>mc_cid</code> and friends), sort the remaining parameters, drop the fragment, trim the trailing slash.</p>
<p>Be careful with parameters that carry meaning. <code>?page=2</code> is a different page. <code>?v=</code> on YouTube is the whole identity of the video. Only strip parameters you can name as tracking.</p>

<h2>Method 1: merge with an extension (fastest)</h2>
<ol>
  <li>Install Bookmark Cleanup and open the checkup screen.</li>
  <li>It reports duplicate <em>groups</em> and the number of redundant links — "96 groups, 214 redundant links" is a typical result for a long-lived profile.</li>
  <li>Choose the keep rule: oldest, deepest folder, or longest title. Oldest is a good default because it reflects when you actually cared about the page.</li>
  <li>Merge. The redundant copies are removed from the working set, and you still get a backup and a confirmation step before anything is written to Chrome.</li>
</ol>

<h2>Method 2: merge by hand (a few duplicates)</h2>
<p>Bookmark Manager → search for the domain → compare the titles. Chrome's search matches title and URL, so searching <code>example.com</code> is more reliable than searching the article title, which may have changed.</p>
<p>Delete the extras with the three-dot menu. If you are unsure which copy to keep, check the folder path: the copy inside "Work / Clients / Acme" is usually the useful one.</p>

<h2>Method 3: a script (for people who like scripts)</h2>
<p>There is no supported way to touch Chrome bookmarks with a userscript or a Node script — the bookmarks database is locked, and reading it directly risks corrupting the profile. The supported surface is the <code>chrome.bookmarks</code> extension API, which means writing a small extension.</p>
<p>If you only need the comparison, the normalisation is twenty lines:</p>
<pre><code>function normalize(raw) {
  const u = new URL(raw);
  u.hash = '';
  u.hostname = u.hostname.replace(/^www\\./, '').toLowerCase();
  const drop = /^(utm_|fbclid$|gclid$|spm$|ref$)/i;
  const params = [...u.searchParams].filter(([k]) => !drop.test(k));
  params.sort((a, b) => a[0].localeCompare(b[0]));
  u.search = new URLSearchParams(params).toString();
  u.pathname = u.pathname.replace(/\\/+$/, '') || '/';
  return u.toString();
}</code></pre>
<p>That function is the entire duplicate detector. Everything else is bookkeeping.</p>

<h2>Which copy should you keep?</h2>
<table>
  <thead><tr><th>Strategy</th><th>Keeps</th><th>Best when</th></tr></thead>
  <tbody>
    <tr><td>Oldest</td><td>The first time you saved it</td><td>You trust your past judgement</td></tr>
    <tr><td>Deepest folder</td><td>The copy with the richest path</td><td>You organised later, more carefully</td></tr>
    <tr><td>Longest title</td><td>The most descriptive title</td><td>Titles were auto-truncated</td></tr>
  </tbody>
</table>
<p>Whichever you pick, keep the <em>folder path</em> in mind: a duplicate in "Unsorted" and a duplicate in "Research / Papers" are not equal, even if the URL is.</p>

<h2>Stopping duplicates at the source</h2>
<ul>
  <li>Save from one device where possible. Sync duplicates usually start with the same page saved twice on two devices.</li>
  <li>Search before saving. Chrome's bookmark search is fast and underused.</li>
  <li>When importing a backup into a profile that already has bookmarks, merge rather than import — a raw import always adds duplicates.</li>
</ul>
`,
    faq: [
      {
        q: 'Does Chrome have a built-in duplicate bookmark finder?',
        a: 'No. The Bookmark Manager can find a specific URL through search, but it cannot list duplicates or merge them. You either do it by hand or use an extension.'
      },
      {
        q: 'Will merging duplicates lose the folder a bookmark was in?',
        a: 'Only if you merge carelessly. Good tools keep the chosen copy in place and delete the others; if the copy you keep sits in a shallow folder, consider moving it first.'
      },
      {
        q: 'Why do duplicates appear after importing bookmarks?',
        a: 'Import adds bookmarks; it does not reconcile them. Importing the same file twice, or importing a backup into a profile that already contains those bookmarks, doubles them.'
      }
    ],
    related: ['cleanup', 'transfer'],
    cta: {
      h2: 'Find your duplicate groups in one click',
      p: 'The checkup screen shows how many redundant links you have before you commit to anything.',
      btn: 'Add to Chrome — Free'
    }
  },

  organize: {
    title: 'Bookmark Organization Methods That Survive Six Months',
    description:
      'Folder depth, naming conventions, and a read-later queue you actually empty. Three bookmark organization systems, and the one failure mode they share.',
    h1: 'Bookmark organization that survives',
    summary:
      'Most bookmark systems fail because they are designed for a collection rather than for retrieval. The two structures that hold up are a shallow folder tree with at most two levels, and a flat list with a search habit. Both require a read-later queue that gets emptied on a schedule.',
    body: `
<p>Every bookmark system looks reasonable on the day you build it. Three folders, clean names, a place for everything. Six months later there is a folder called "misc2" and 400 unsorted links.</p>
<p>The failure is structural, not personal: the system was designed to <em>store</em>, and you needed something designed to <em>retrieve</em>.</p>

<h2>The one question that decides your structure</h2>
<p>Ask yourself: <strong>when I need a saved link again, do I search for it, or do I browse to it?</strong></p>
<ul>
  <li><strong>Search</strong> (most people, honestly): you want a flat list and good titles. Folders are decorative.</li>
  <li><strong>Browse</strong>: you want a small, stable set of folders that map to contexts, not topics.</li>
</ul>
<p>Answer that before choosing a method. Most failed systems are browse-shaped folders maintained by someone who actually searches.</p>

<h2>Method A: shallow folders (browse-oriented)</h2>
<p>Two levels maximum. Top level is a <em>context</em>, second level is a <em>project</em>. Never a third level.</p>
<pre><code>Work
  ├─ Clients
  ├─ Internal
  └─ Reading
Learning
  ├─ Languages
  └─ Systems
Personal
  ├─ Finance
  ├─ Travel
  └─ Recipes</code></pre>
<p>Rules that make it stay usable:</p>
<ul>
  <li><strong>Seven top-level folders, not seventeen.</strong> The working-memory limit is real; if you need a scrollbar to see your folders, there are too many.</li>
  <li><strong>Name folders after when you use them, not what they contain.</strong> "Tax 2026" gets used. "Finance / Documents / Reference" does not.</li>
  <li><strong>One inbox folder, emptied weekly.</strong> Every system needs an intake buffer. The failure mode is an inbox that is never emptied.</li>
</ul>

<h2>Method B: flat list plus search (search-oriented)</h2>
<p>Keep almost nothing in folders. Rely on the address bar and bookmark search.</p>
<ul>
  <li>Everything lives in one folder, or in the bar if you use it daily.</li>
  <li>Titles are the index, so fix them on save: <em>"SQLite WAL mode — pitfalls"</em> beats <em>"sqlite.org/docs/wal.html"</em>.</li>
  <li>Chrome's bookmark search matches title and URL, so a good title is the whole retrieval system.</li>
</ul>
<p>This method is unpopular in advice columns and extremely common in practice, because it costs nothing at save time and search is fast enough.</p>

<h2>Method C: tags (needs a tool)</h2>
<p>Tags beat folders for cross-cutting links: a page can be both "research" and "writing". Chrome does not support bookmark tags, so this means a separate service or an extension that maintains its own metadata. The trade-off is real: you gain multi-dimensional retrieval, you lose the ability to see your bookmarks in any other browser.</p>

<h2>The read-later queue is the actual problem</h2>
<p>Most "bookmarks" are not references. They are a promise to read something later. That promise is a queue, and queues have one requirement: they must drain.</p>
<div class="callout"><p><strong>Rule:</strong> if a bookmark has been in the read-later folder for 30 days and you have not opened it, delete it. Not archive — delete. If it mattered, you would have read it. The article will still exist.</p></div>
<p>Separate the two populations and both get easier: references stay small and stable, the queue stays shallow and disposable.</p>

<h2>Keeping it clean</h2>
<table>
  <thead><tr><th>Cadence</th><th>Action</th><th>Time</th></tr></thead>
  <tbody>
    <tr><td>Daily</td><td>Do not save anything you cannot place</td><td>0</td></tr>
    <tr><td>Weekly</td><td>Empty the read-later queue</td><td>5 min</td></tr>
    <tr><td>Monthly</td><td>One review pass over everything</td><td>10 min</td></tr>
    <tr><td>Quarterly</td><td>Delete folders you have not opened</td><td>3 min</td></tr>
  </tbody>
</table>
<p>The daily rule carries most of the weight. A bookmark you hesitate over is a bookmark you will never use.</p>
`,
    faq: [
      {
        q: 'How many folders should a bookmark system have?',
        a: 'Seven or fewer at the top level is a good ceiling. Beyond that, folders stop being navigation and become a search problem with extra steps.'
      },
      {
        q: 'Are folders or tags better for bookmarks?',
        a: 'Folders win on portability — every browser understands them. Tags win on cross-cutting retrieval, but require a tool that stores them, and that tool usually becomes a lock-in.'
      },
      {
        q: 'Should I delete bookmarks I have not opened in a year?',
        a: 'Yes, with one exception: records you may need to prove something (receipts, contracts, references for a project). Everything else is a candidate.'
      }
    ],
    related: ['cleanup', 'duplicates'],
    cta: {
      h2: 'Rebuild the structure in one pass',
      p: 'Move cards between folders as you review them, and the new tree gets written back in one go.',
      btn: 'Add to Chrome — Free'
    }
  },

  transfer: {
    title: 'Import and Export Bookmarks Between Browsers',
    description:
      'How bookmark export files work, where each browser hides the option, what survives a transfer, and the encoding problem that mangles non-English titles.',
    h1: 'Import and export bookmarks between browsers',
    summary:
      'Every major browser imports and exports bookmarks as a Netscape Bookmark HTML file — a nested definition list of links and folders. Export from the source browser, import into the target, and expect folder structure to survive while favicons, tags and visit history do not.',
    body: `
<p>Bookmark portability runs on a file format from 1996. It is called <em>Netscape Bookmark File Format</em>, it has no specification beyond an informal description, and it is the only thing every browser agrees on.</p>
<p>Knowing its shape explains most transfer problems before they happen.</p>

<h2>Where the option lives in each browser</h2>
<table>
  <thead><tr><th>Browser</th><th>Export</th><th>Import</th></tr></thead>
  <tbody>
    <tr><td>Chrome</td><td>Bookmark Manager → ⋮ → Export bookmarks</td><td>Bookmark Manager → ⋮ → Import bookmarks</td></tr>
    <tr><td>Edge</td><td>Favorites → ⋯ → Export favourites</td><td>Favorites → ⋯ → Import favourites</td></tr>
    <tr><td>Firefox</td><td>Library → Import and Backup → Export Bookmarks to HTML</td><td>Library → Import and Backup → Import Bookmarks from HTML</td></tr>
    <tr><td>Safari</td><td>File → Export → Bookmarks…</td><td>File → Import From → Bookmarks.html</td></tr>
  </tbody>
</table>
<p>Chrome and Edge both write a file named <code>bookmarks_YYYY_MM_DD.html</code> into your Downloads folder.</p>

<h2>What the file actually contains</h2>
<pre><code>&lt;!DOCTYPE NETSCAPE-Bookmark-file-1&gt;
&lt;META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8"&gt;
&lt;TITLE&gt;Bookmarks&lt;/TITLE&gt;
&lt;H1&gt;Bookmarks&lt;/H1&gt;
&lt;DL&gt;&lt;p&gt;
    &lt;DT&gt;&lt;H3&gt;Work&lt;/H3&gt;
    &lt;DL&gt;&lt;p&gt;
        &lt;DT&gt;&lt;A HREF="https://example.com/post" ADD_DATE="1700000000"&gt;A post&lt;/A&gt;
    &lt;/DL&gt;&lt;p&gt;
&lt;/DL&gt;&lt;p&gt;</code></pre>
<p>That is the whole format: a <code>&lt;DL&gt;</code> list of <code>&lt;DT&gt;</code> entries, where each entry is either an <code>&lt;H3&gt;</code> folder (followed by a nested <code>&lt;DL&gt;</code>) or an <code>&lt;A&gt;</code> link. <code>ADD_DATE</code> is a Unix timestamp in seconds.</p>

<h2>What survives a transfer</h2>
<table>
  <thead><tr><th>Data</th><th>Survives</th><th>Notes</th></tr></thead>
  <tbody>
    <tr><td>URLs</td><td class="yes">Yes</td><td>The only thing that really matters</td></tr>
    <tr><td>Folder structure</td><td class="yes">Yes</td><td>Nesting is preserved, including empty folders</td></tr>
    <tr><td>Titles</td><td class="yes">Yes</td><td>As stored, including auto-generated ones</td></tr>
    <tr><td>Add dates</td><td class="yes">Usually</td><td>Some exporters drop <code>ADD_DATE</code></td></tr>
    <tr><td>Favicons</td><td class="no">No</td><td>Refetched by the target browser</td></tr>
    <tr><td>Tags / keywords</td><td class="no">No</td><td>Not part of the format</td></tr>
    <tr><td>Visit history</td><td class="no">No</td><td>Lives in a separate database</td></tr>
    <tr><td>Bookmark bar vs other</td><td class="no">Sort of</td><td>Depends on the folder names the exporter used</td></tr>
  </tbody>
</table>

<h2>The encoding problem</h2>
<p>The file declares UTF-8. Not every exporter honours that. If your titles contain Chinese, Japanese or Korean text and the file was produced by an older tool, the target browser may show <code>?????</code> or mojibake.</p>
<p>Two fixes, in order of preference:</p>
<ul>
  <li>Re-export from the source browser with a current version. This solves it almost every time.</li>
  <li>If the file is stuck, decode it as GBK (for Simplified Chinese) or Shift-JIS (for Japanese) and re-save as UTF-8 before importing. A capable importer will also try a fallback decoder when it sees replacement characters.</li>
</ul>

<h2>Why imports create duplicates</h2>
<p>Importing is additive. Chrome does not check whether a bookmark is already present — it appends the file's contents to your existing tree. Import the same file twice and everything doubles.</p>
<p>The reliable sequence is: <strong>clean before importing, not after.</strong> Merge duplicates in the file's source, or import into a fresh profile, review, then export the cleaned result.</p>

<div class="callout"><p><strong>A safer migration path:</strong> export from the old browser → import into a spare Chrome profile → clean it there → export again → import that clean file into your main profile. One clean import beats two messy ones.</p></div>

<h2>Exporting as a backup, not just a transfer</h2>
<p>An HTML export is a snapshot of URLs and folders. It is not a backup of your browsing state, and it does not include tab groups, open sessions or history.</p>
<p>Before any bulk edit of your bookmarks, take both: an HTML export for portability, and a JSON snapshot from the tool doing the edit for an exact restore. The HTML is for other browsers; the JSON is for going back.</p>
`,
    faq: [
      {
        q: 'What file format do browsers use for bookmarks?',
        a: 'Netscape Bookmark File Format — an HTML file with a DOCTYPE of NETSCAPE-Bookmark-file-1 and a nested definition list of folders and links. Every major browser reads and writes it.'
      },
      {
        q: 'Will importing bookmarks overwrite what I already have?',
        a: 'No. Import is additive — it merges the file into your existing tree, which is exactly why duplicates appear. Use a clean file, or clean afterwards.'
      },
      {
        q: 'Why are my bookmark folder names in a different language after import?',
        a: 'Chrome and Edge localise the top-level folder names ("Bookmarks bar" / "Other bookmarks"). After a cross-language import you may end up with both language versions of the same root folder.'
      }
    ],
    related: ['cleanup', 'duplicates'],
    cta: {
      h2: 'Import, review, export clean',
      p: 'Bring in an HTML file from any browser, clean it card by card, then write it back or export it again.',
      btn: 'Add to Chrome — Free'
    }
  },

  terms: {
    title: 'Terms of Service — Bookmark Cleanup',
    description: 'Terms of service for the Bookmark Cleanup browser extension and website, operated by mynav.',
    h1: 'Terms of Service',
    updated: 'Last updated: 2 December 2026',
    body: `
<p>These terms govern your use of the Bookmark Cleanup browser extension ("the extension") and the website at bookmark-cleanup.mynav.top ("the site"), both operated by <strong>mynav</strong>. By installing the extension or using the site, you agree to them.</p>

<h2>1. What the service is</h2>
<p>The extension is a local tool that reads, edits and rewrites the bookmarks stored in your browser profile. It has no user accounts and no server-side storage of your bookmarks. The site is informational.</p>

<h2>2. Licence</h2>
<p>The extension is released under the MIT Licence. You may use, copy, modify and redistribute it under those terms. The site content is © 2026 mynav unless stated otherwise.</p>

<h2>3. Your responsibility for backups</h2>
<p>The extension can overwrite the bookmarks in your browser. <strong>You are responsible for keeping your own backup.</strong> The extension offers an automatic HTML export and a JSON snapshot before writing, but it cannot guarantee that a backup exists, that a file was saved, or that your device will not fail during the operation.</p>
<p>Do not use the write-back feature on bookmarks you cannot afford to lose without first confirming that a backup file has been created and that you can open it.</p>

<h2>4. No warranty</h2>
<p>The extension and the site are provided "as is", without warranty of any kind, express or implied, including but not limited to fitness for a particular purpose and non-infringement. The authors are not liable for any claim, damage or other liability arising from the use of the software, including loss of bookmarks or other data.</p>

<h2>5. Acceptable use</h2>
<ul>
  <li>Do not redistribute the extension as your own product or remove attribution.</li>
  <li>Do not use the site to distribute malware or to impersonate mynav.</li>
  <li>Do not attempt to disrupt the site's availability.</li>
</ul>

<h2>6. Third-party services</h2>
<p>The site is hosted by Cloudflare. Links to other sites, including mynav.top and the browser extension stores, are provided for convenience; we are not responsible for their content or practices.</p>

<h2>7. Changes</h2>
<p>These terms may be updated. Material changes will be reflected in the "last updated" date above. Continued use after a change constitutes acceptance.</p>

<h2>8. Contact</h2>
<p>Questions about these terms: <a href="mailto:support@mynav.top">support@mynav.top</a>.</p>
`
  },

  privacy: {
    title: 'Privacy Policy — Bookmark Cleanup',
    description:
      'What Bookmark Cleanup reads, where data is stored, and why your bookmarks never leave your browser. Permission by permission.',
    h1: 'Privacy Policy',
    updated: 'Last updated: 2 December 2026',
    body: `
<p>Bookmark Cleanup is built so that your bookmarks do not leave your device. This page explains exactly what the extension reads, what it stores, and what it never does. Operator: <strong>mynav</strong>.</p>

<h2>The short version</h2>
<ul>
  <li>No account, no sign-in, no server that receives your bookmarks.</li>
  <li>Your bookmark tree is processed inside your browser and stored in your browser's local extension storage.</li>
  <li>No analytics, no advertising identifiers, no tracking pixels.</li>
  <li>Uninstalling the extension removes its local data.</li>
</ul>

<h2>Permissions, one by one</h2>
<table>
  <thead><tr><th>Permission</th><th>Why it is needed</th></tr></thead>
  <tbody>
    <tr><td><code>bookmarks</code></td><td>Read your bookmark tree, and write it back when you explicitly confirm. This is the core function of the product.</td></tr>
    <tr><td><code>storage</code></td><td>Keep your settings, the current review session, and cached page previews locally.</td></tr>
    <tr><td><code>unlimitedStorage</code></td><td>Allow the local preview cache to hold tens of thousands of entries without hitting the default quota.</td></tr>
    <tr><td><code>favicon</code></td><td>Display the site icon for each bookmark. Resolved locally through Chrome's own favicon cache.</td></tr>
    <tr><td>Optional site access</td><td>Requested only if you turn on live previews or poster images. Used to read the page's title, description and cover image so the card is not blank.</td></tr>
  </tbody>
</table>

<h2>What the optional site access does</h2>
<p>With your permission, the extension may request a bookmarked URL directly from your browser to read its <code>&lt;title&gt;</code>, meta description and Open Graph image, and to check whether the site allows being embedded in a frame. The response is parsed locally; only the extracted title, description, image URL and a timestamp are cached. Page content is not stored, and no request is routed through a mynav server.</p>
<p>You can revoke this permission at any time from <code>chrome://extensions</code> → Bookmark Cleanup → Site access. Without it, cards show the site icon and title only.</p>

<h2>What is stored, and where</h2>
<p>All data lives in <code>chrome.storage.local</code> inside your browser profile:</p>
<ul>
  <li>Settings (language, duplicate strategy, write-back scope).</li>
  <li>The current review session, so a closed tab does not lose your progress.</li>
  <li>A snapshot of your bookmark tree, kept so you can restore after a write.</li>
  <li>Cached preview metadata, capped and evicted oldest-first.</li>
</ul>
<p>Nothing in that list is transmitted anywhere. Removing the extension deletes it.</p>

<h2>Backup files</h2>
<p>When you download a backup, the file is generated in your browser and saved to your downloads folder by your browser. It is not uploaded. You control where it goes and when it is deleted.</p>

<h2>The website</h2>
<p>The site is a static site hosted on Cloudflare Pages. It sets no cookies and runs no analytics scripts. Cloudflare processes standard request logs (IP address, user agent, requested path) as part of serving any website; see Cloudflare's privacy policy for details. The language suggestion banner uses <code>localStorage</code> to remember that you dismissed it — that value stays on your device.</p>

<h2>Children</h2>
<p>The extension is not directed at children under 13 and collects no personal data from anyone.</p>

<h2>Changes</h2>
<p>If this policy changes, the date above changes with it. Material changes will also be noted in the extension's release notes.</p>

<h2>Contact</h2>
<p>Privacy questions: <a href="mailto:support@mynav.top">support@mynav.top</a>.</p>
`
  }
};
