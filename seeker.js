(() => {
  "use strict";
  // Recorded JMZ operands. Never reconstruct an earlier reading from the final core.
  const trials = JSON.parse(document.getElementById("trials").textContent);
  const lab = document.getElementById("seeker");
  const steps = [
    {
      title: "Where does the search start?", opening: 0, end: 1,
      text: "Can Seeker stop Mice before it starts a second process? Seeker’s pointer holds 12. On turn 1 it adds a stride of 7. On turn 2 it checks the new address.",
      prompt: "Which cell does Seeker check first?", options: [7, 12, 19], answer: 2,
      hint: "Start with the pointer and add one stride before reading.",
      why: "12 + 7 = 19. Adding 7 again takes the search to 26."
    },
    {
      title: "What can Seeker see?", opening: 1, end: 3,
      text: "Seeker tests the second number in each cell, the B-field. It flags a cell if B is nonzero. Compare these readings.",
      readings: true, prompt: "Which cell triggers a write?", options: [26, 33, 40], answer: 1,
      hint: "Ignore the instruction names. Which second number differs from zero?",
      why: "Seeker flags data at 33 and skips a working jump at 40. It only tests B."
    },
    {
      title: "What does a flag cost?", opening: 3, end: 4,
      text: "Seeker flags cell 33 on turn 6. A skip takes two turns to reach the next check. After a flag, Seeker must write DAT, jump back, add 7 and check. Each action takes one turn.",
      prompt: "On which turn does it check cell 40?", options: [8, 9, 10], answer: 2,
      hint: "Count four actions after turn 6. Writing and jumping cost two extra turns.",
      why: "Write on 7, jump on 8, add on 9, check on 10. The jump at 40 escapes. On turn 73 Mice splits, starting a child."
    },
    {
      title: "Move Mice one cell", opening: 4, end: 4, base: 32,
      text: "Load Mice at 32 instead of 31. On turn 10, cell 40 now holds SEQ with B = 792. Mice will run cell 40 on turn 11. Seeker acts first each turn. Running DAT stops a process.",
      prompt: "Will Mice stop or split?", options: ["Stop", "Split"], answer: 0,
      hint: "B is nonzero. What will be in cell 40 after Seeker acts on turn 11?",
      why: "Seeker replaces SEQ with DAT on turn 11. Mice runs it that very turn and stops. The search addresses stayed the same."
    },
    {
      title: "Is quicker always better?", opening: 5, end: 5, stride: 5,
      text: "Load Mice at 31 again. Stride 7 flagged data on turn 6. Stride 5 first flags data on turn 8, then flags cell 37 on turn 12. Mice will run 37 on turn 14.",
      prompt: "Which stride stops Mice before it splits?", options: [5, 7, "Both"], answer: 0,
      hint: "Stride 7 let Mice split. For stride 5, compare the write on turn 13 with the read on turn 14.",
      why: "Stride 5 writes DAT at 37 on turn 13. Mice runs it on turn 14. Stride 5 flags later but stops Mice in time."
    },
    {
      title: "Beat the first split", opening: 0, practice: true,
      text: "Can you find a split with no flags? Try stride 11. Change one setting at a time. Predict first, then replay every check. Will Mice stop early or split on turn 73?",
      prompt: "Predict what happens to Mice.", options: ["Stop", "Split"]
    }
  ];
  const find = selector => lab.querySelector(selector);
  const each = (selector, fn) => lab.querySelectorAll(selector).forEach(fn);
  const match = (stride, base) => trials.find(t => t.stride === stride && t.base === base);
  let stage, step, trial, position, unlocked;
  const limit = () => unlocked ? step.end ?? trial.checks.length : step.opening;

  function draw(index) {
    position = Math.max(0, Math.min(index, limit()));
    const {stride, base, checks} = trial;
    const read = checks[position - 1];
    const current = read?.cell ?? 12;
    const start = 12 + 40 * Math.floor((current - 12) / 40);
    const visited = checks.slice(0, position).filter(c => c.cell >= start);
    find("#listing").textContent = "Stride " + stride + " · Mice loaded at " + base + "–" + (base + 13);
    const map = find("#scan");
    map.setAttribute("aria-label", "Cells " + start + " to " + (start + 39) + ". Checks in view. " +
      visited.map(c => "Cell " + c.cell + (c.b ? " flagged" : " skipped")).join(", "));
    map.innerHTML = Array.from({length: 40}, (_, i) => {
      const cell = start + i;
      const check = visited.find(c => c.cell === cell);
      const marker = check ? (check.b ? "!" : "·") : "";
      return '<span class="' + (cell >= base && cell < base + 14 ? "mice" : "") +
        (cell === current ? " current" : "") + '">' + cell + marker + "</span>";
    }).join("");
    find("#turn").textContent = read ? "Check " + position + " · Turn " + read.turn + " · Cell " + read.cell : "Before turn 1";
    find("#reading").textContent = read ? read.opcode + " · B = " + read.b : "Pointer = 12";
    find("#action").textContent = !read ? "The outline shows the pointer’s initial value." :
      read.write ? "Flag · Seeker writes DAT here on turn " + read.write + "." : "Skip · Seeker adds the stride again.";
    each("[data-move]", button => {
      const back = ["first", "prev"].includes(button.dataset.move);
      button.setAttribute("aria-disabled", back ? position === 0 : position === limit());
    });
    const flag = checks.find(c => c.b);
    find("#stats").textContent = step.practice && unlocked ?
      (flag ? "First flag on turn " + flag.turn : "No flags") + " · " + checks.length + " checks in all" : "";
  }

  function answer(index) {
    const correct = index === (step.practice ? Number(trial.split) : step.answer);
    unlocked = correct || !!step.practice;
    // Open near Mice, keeping later checks available via Next and Last.
    draw(step.practice ? trial.checks.filter(c => c.cell <= 51).length : limit());
    let message = correct ? step.why : step.hint;
    if (step.practice) message = trial.split ?
      "Mice queues a child at " + trial.cell + " on turn " + trial.turn + ". Both survive to the limit." :
      "Mice stops at " + trial.cell + " on turn " + trial.turn + ". Seeker wins.";
    each("[data-choice]", (other, i) => {
      other.setAttribute("aria-pressed", i === index);
      other.classList.toggle("correct", i === index && correct);
    });
    find("#feedback").textContent = (correct ? "Correct. " : "Look again. ") + message;
    find("#next").hidden = !unlocked;
  }

  function picker(id, title, values, selected) {
    return '<label>' + title + ' <select id="' + id + '">' + values.map(v =>
      '<option' + (v === selected ? ' selected' : '') + '>' + v + '</option>').join("") + '</select></label>';
  }

  function openStep(n, focus = true) {
    stage = n;
    step = steps[n];
    unlocked = false;
    trial = match(step.stride ?? 7, step.base ?? 31);
    lab.innerHTML = '<div class="progress"><span>Step ' + (n + 1) + ' of 6</span>' +
      '<progress value="' + (n + 1) + '" max="6" aria-label="Experiment progress"></progress><button id="restart">Restart</button></div>' +
      '<div class="experiment"><div class="question"><h2 tabindex="-1">' + step.title + '</h2><p>' + step.text + '</p>' +
      (step.readings ? '<table><thead><tr><th>Cell</th><th>Code</th><th>B</th></tr></thead><tbody>' +
        trial.checks.slice(1, 4).map(c => '<tr><th scope="row">' + c.cell + '</th><td>' + c.opcode + '</td><td>' + c.b + '</td></tr>').join("") +
        '</tbody></table>' : '') +
      (step.practice ? '<div class="settings">' + picker("stride", "Stride", [5, 7, 11], trial.stride) +
        picker("base", "Load Mice at", [29, 30, 31, 32, 33, 34, 35], trial.base) + '</div><p id="previous"></p>' : "") +
      '</div><div class="trace"><code id="listing"></code><div id="scan" role="img"></div>' +
      '<p>Underlined = Mice at load &nbsp; · = skip &nbsp; ! = flag</p>' +
      '<div role="status" aria-atomic="true"><p id="turn"></p><b id="reading"></b><p id="action"></p></div>' +
      '<div class="trace-controls"><button data-move="first">Start</button><button data-move="prev">Previous</button>' +
      '<button data-move="next">Next</button><button data-move="last">Last</button></div><p id="stats"></p>' +
      '</div><div class="console"><div id="prompt">' + step.prompt + '</div>' +
      '<div class="choices" role="group" aria-labelledby="prompt">' +
      step.options.map((opt, i) => '<button aria-pressed="false" data-choice="' + i + '">' + opt + '</button>').join("") +
      '</div><p id="feedback" role="status"></p></div></div>' +
      '<div class="controls"><button id="prev" class="textlink"' + (!n ? " hidden" : "") + '>Back</button>' +
      '<button id="next" class="button" hidden>' + (step.practice ? "Explain the search" : "Continue") + ' →</button></div>';
    draw(step.opening);
    if (focus) {
      find("h2").focus({preventScroll: true});
      lab.scrollIntoView({block: "start"});
    }
  }

  lab.addEventListener("change", () => {
    if (!step.practice) return;
    if (unlocked) {
      find("#previous").textContent = "Previous · Stride " + trial.stride + " · load " + trial.base +
        (trial.split ? " · split" : " · stop") + " on " + trial.turn;
    }
    trial = match(Number(find("#stride").value), Number(find("#base").value));
    unlocked = false;
    each("[data-choice]", button => {
      button.setAttribute("aria-pressed", "false");
      button.classList.remove("correct");
    });
    find("#feedback").textContent = "";
    find("#next").hidden = true;
    draw(0);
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
