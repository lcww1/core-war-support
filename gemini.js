(() => {
  "use strict";
  const lab = document.getElementById("gemini");
  const hints = {
    Follow: "Follow the copy. Gaps start at 100 and grow by one.",
    Fixed: "Jump 100 from the current entry. Let the copy drift.",
    Reset: "Restore 99 in each copy, then jump 100 from the entry."
  };
  const steps = [
    {
      title: "Where does the copy begin?", opening: 0, end: 1,
      text: "Gemini copies its nine cells, then jumps into the copy. A pointer tells MOV where to write. Add the pointer’s own address to the number it holds. Cell 1 holds 99.",
      prompt: "Where does the first write land?", options: [99, 100, 101], answer: 1,
      hint: "Count 99 cells forward from cell 1. MOV uses the pointer’s address as its starting point.",
      why: "1 + 99 = 100. The copy goes into 100 to 108. Its first instruction to run is MOV at 102."
    },
    {
      title: "Catch the pointer changing", opening: 1, end: 3,
      text: "MOV copies one cell at a time. First it copies cell 0 to 100. Two ADDs increase both pointers by one. On turn 6, MOV copies cell 1 to 101. Which value does it read from cell 1?",
      prompt: "What number gets copied into 101?", options: [100, 99, 101], answer: 0,
      hint: "The destination pointer has already increased once by the time MOV copies it.",
      why: "Cell 101 inherits 100. Use Previous to see the change on turn 3. The original pointer began at 99."
    },
    {
      title: "Measure the next hop", opening: 3, end: 6,
      text: "Gemini jumps to MOV at 102. The new destination pointer at 101 holds 100. Add those two numbers to find where Gemini will put the first cell of its next copy.",
      prompt: "Where does the second copy begin?", options: [199, 200, 201], answer: 2,
      hint: "Count forward from cell 101. Its new value is 100.",
      why: "101 + 100 = 201. The gaps between copies grow from 100 to 101. MOV will be at 203."
    },
    {
      title: "Try a fixed jump", opening: 9, plan: "Fixed",
      text: "The second copy begins at 201. The first two cells hold data (DAT), then comes MOV. Normally Gemini follows the pointer to MOV. Instead, jump exactly 100 cells from the last entry, 102. Running DAT stops Gemini.",
      prompt: "What runs after the second jump?", options: ["MOV", "DAT"], answer: 1,
      hint: "The fixed jump lands at 202. The new copy starts at 201 with two DAT cells.",
      why: "102 + 100 = 202. That is DAT. Gemini stops on turn 93, one cell short of MOV at 203."
    },
    {
      title: "Repair the copy", opening: 3, plan: "Reset",
      text: "Keep the fixed jump. To put MOV at 202, the second copy must begin at 200. Before the first jump, reset the copied destination pointer at 101. Which number makes it point to 200?",
      prompt: "What should cell 101 hold?", options: [99, 100, 101], answer: 0,
      hint: "Subtract the pointer’s address, 101, from the target address, 200.",
      why: "101 + 99 = 200. The same jump to 202 now reaches MOV. Compare turns 6 and 45 to see the repair."
    },
    {
      title: "Predict the landing", opening: 0, practice: true,
      text: "Start at MOV in cell 2. Try all three rules at hop 2. Then try hop 8. After cell 799, wrap to 0.",
      prompt: "Where will MOV run, or will Gemini stop?"
    }
  ];

  // A small model of the three nine-cell loops. Preserve the value at the
  // instant the pointer is copied. Later additions only affect the original.
  function run(rule, hops) {
    let origin = 0, pointer = 99;
    const frames = [{hop: 1, turn: 0, origin, pointer, count: 0,
      note: "Gemini runs MOV at 2. Its destination pointer lives at 1."}];
    const path = [2];
    for (let hop = 1; hop <= hops; hop++) {
      const base = (origin + 1 + pointer) % 800;
      const record = (t, count, note, stored, landing) => frames.push({
        hop, turn: 46 * (hop - 1) + t, origin, pointer, base, count, note, stored, landing
      });
      record(1, 1, "MOV copies the first cell. The destination pointer has yet to move.");
      pointer++;
      record(3, 1, "Two ADDs advance the pointers. The destination pointer now holds " + pointer + ".");
      let stored = pointer;
      record(6, 2, "MOV copies the destination pointer itself. The copy inherits " + stored + ".", stored);
      pointer += 8; // eight more cells, then the last instruction before the jump
      if (rule === "Reset") stored = 99;
      else pointer -= 7;
      record(45, 9, rule === "Reset" ? "All nine cells are in place. Reset restores 99 in the copy’s pointer." :
        "All nine cells are in place. Subtracting 7 aims the old pointer at the new MOV.", stored);
      const landing = (rule === "Follow" ? origin + 1 + pointer : origin + 2 + 100) % 800;
      path.push(landing);
      record(46, 9, "The jump chooses cell " + landing + ". The next turn runs what is there.", stored, landing);
      const stopped = landing !== base + 2;
      if (stopped || hop === hops) {
        record(47, 9, stopped ? "Gemini runs DAT at " + landing + " and stops. The new MOV is one cell ahead." :
          "Gemini runs MOV at " + landing + " and begins copying again.", stored, landing);
        return {frames, path, landing, stopped};
      }
      pointer = stored;
      origin = base;
    }
  }

  const find = selector => lab.querySelector(selector);
  const each = (selector, fn) => lab.querySelectorAll(selector).forEach(fn);
  let stage, step, plan, goal, trial, position, unlocked, options;
  const limit = () => unlocked ? step.end ?? trial.frames.length - 1 : step.opening;
  function row(start, pointer, count, landing) {
    return ["Source", "Destination", "Entry"].map((name, i) => {
      const address = start === undefined ? "?" : start + i;
      const marked = landing === address;
      const op = i >= count ? "—" : i === 2 ? "MOV" : "DAT";
      const detail = i === 1 && pointer !== undefined ? "B = " + pointer : "";
      return '<div role="img" aria-label="' + name + ', cell ' + address + ', ' +
        (i >= count ? 'Not copied' : op) + ' ' + detail + (marked ? '. Jump target' : '') +
        '" class="' + (marked ? 'landing' : '') + '"><small>' + name + '</small><b>' +
        address + '</b><code>' + op + '</code><span>' + detail + '</span></div>';
    }).join("");
  }
  function draw(index) {
    position = Math.max(0, Math.min(index, limit()));
    const frame = trial.frames[position];
    find("#turn").textContent = plan + " · Hop " + frame.hop + " · Turn " + frame.turn;
    find("#old").innerHTML = row(frame.origin, frame.pointer, 9);
    find("#copied").textContent = "New copy · " + frame.count + " of 9 cells written";
    find("#new").innerHTML = row(frame.base, frame.stored, frame.count, frame.landing);
    find("#action").textContent = frame.note;
    each("[data-move]", button => {
      const back = ["first", "prev"].includes(button.dataset.move);
      button.setAttribute("aria-disabled", back ? position === 0 : position === limit());
    });
    find("#path").textContent = step.practice && unlocked ? "Jump path · " + trial.path.join(" → ") : "";
  }
  function answer(index) {
    const correct = step.practice ? options[index] === (trial.stopped ? "Stop" : trial.landing) : index === step.answer;
    unlocked = correct || !!step.practice;
    draw(limit());
    let message = correct ? step.why : step.hint;
    if (step.practice) message = trial.stopped ? "Gemini runs DAT at 202 on turn 93. It never makes a third jump." :
      "MOV runs at " + trial.landing + " on turn " + trial.frames.at(-1).turn + ". Gemini keeps going.";
    each("[data-choice]", (other, i) => {
      other.setAttribute("aria-pressed", i === index);
      other.classList.toggle("correct", i === index && correct);
    });
    find("#feedback").textContent = (correct ? "Correct. " : "Look again. ") + message;
    find("#next").hidden = !unlocked;
  }
  function load() {
    unlocked = false;
    trial = run(plan, goal);
    const direct = 2 + 100 * goal;
    options = step.options ?? [direct % 800, (direct + goal * (goal - 1) / 2) % 800, "Stop"];
    if (step.practice) find("#hint").textContent = hints[plan];
    find(".choices").innerHTML = options.map((opt, i) =>
      '<button aria-pressed="false" data-choice="' + i + '">' + opt + '</button>').join("");
    find("#feedback").textContent = "";
    find("#next").hidden = true;
    draw(step.opening);
  }
  function picker(id, title, values) {
    return '<label>' + title + ' <select id="' + id + '">' + values.map(v =>
      '<option>' + v + '</option>').join("") + '</select></label>';
  }
  function openStep(n, focus = true) {
    stage = n;
    step = steps[n];
    plan = step.plan ?? "Follow";
    goal = 2;
    lab.innerHTML = '<div class="progress"><span>Step ' + (n + 1) + ' of 6</span>' +
      '<progress value="' + (n + 1) + '" max="6" aria-label="Experiment progress"></progress><button id="restart">Restart</button></div>' +
      '<div class="experiment"><div class="question"><h2 tabindex="-1">' + step.title + '</h2><p>' + step.text + '</p>' +
      (step.practice ? '<div class="settings">' + picker("plan", "Rule", Object.keys(hints)) +
        picker("goal", "Hop", [2, 3, 4, 5, 6, 7, 8]) + '</div><p id="hint"></p><p id="previous"></p>' : "") +
      '</div><div class="trace"><p id="turn"></p><p>Copying from</p><div id="old" class="strip"></div>' +
      '<p id="copied"></p><div id="new" class="strip"></div><p id="action" role="status"></p>' +
      '<div class="trace-controls"><button data-move="first">Start</button><button data-move="prev">Previous</button>' +
      '<button data-move="next">Next</button><button data-move="last">Last</button></div><p id="path"></p>' +
      '<p class="legend">Key turns only. Each row shows the first three cells. B is the number in the destination pointer. An outline marks the landing.</p>' +
      '</div><div class="console"><div id="prompt">' + step.prompt + '</div>' +
      '<div class="choices" role="group" aria-labelledby="prompt"></div><p id="feedback" role="status"></p></div></div>' +
      '<div class="controls"><button id="prev" class="textlink"' + (!n ? " hidden" : "") + '>Back</button>' +
      '<button id="next" class="button" hidden>' + (step.practice ? "Explain the drift" : "Continue") + ' →</button></div>';
    load();
    if (focus) {
      find("h2").focus({preventScroll: true});
      lab.scrollIntoView({block: "start"});
    }
  }

  lab.addEventListener("change", () => {
    if (!step.practice) return;
    if (unlocked) {
      find("#previous").textContent = "Previous · " + plan + " · hop " + goal +
        (trial.stopped ? " · DAT at 202" : " · MOV at " + trial.landing);
    }
    plan = find("#plan").value;
    goal = Number(find("#goal").value);
    load();
  });
  lab.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button || button.getAttribute("aria-disabled") === "true") return;
    const {move, choice} = button.dataset;
    if (move) draw({first: 0, prev: position - 1, next: position + 1, last: limit()}[move]);
    else if (choice !== undefined) answer(Number(choice));
    else if (button.id === "restart") openStep(0);
    else if (button.id === "prev") openStep(stage - 1);
    else if (button.id === "next" && !step.practice) openStep(stage + 1);
    else if (button.id === "next") {
      const proof = document.getElementById("proof");
      proof.open = true;
      proof.querySelector("summary").focus();
      proof.scrollIntoView();
    }
  });
  openStep(0, false);
})();
