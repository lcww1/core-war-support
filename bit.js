(() => {
  "use strict";
  const lab = document.getElementById("bit");
  const steps = [
    {
      title: "Who goes first?", opening: 1, end: 2, rule: "Fixed", base: 7,
      text: "Imp Ring writes MOV to cell 58 on turn 7 and reads it on turn 8. One Bit wins by slipping DAT between them. It fires on turn 7 again in round 2, but now One Bit goes first.",
      prompt: "What will Ring read in round 2?", options: ["DAT", "MOV", "JMP"], answer: 1,
      hint: "On turn 7, One Bit writes first. What does Ring write second?",
      why: "Ring writes MOV over DAT later on turn 7. The shot was too early."
    },
    {
      title: "Repeat the same shot", opening: 2, end: 4, rule: "Fixed", base: 7,
      text: "The core resets each round. Ring goes first in rounds 1 and 3. One Bit goes first in rounds 2 and 4. Fixed fires on turn 7 every time. A miss gives a tie.",
      prompt: "How many rounds will One Bit win?", options: ["0", "2", "4"], answer: 1,
      hint: "Rounds 3 and 4 repeat rounds 1 and 2.",
      why: "Two wins. Going first spoils the turn 7 shot in rounds 2 and 4."
    },
    {
      title: "Keep one bit", opening: 1, end: 2, rule: "Flip", base: 7,
      text: "One bit holds 0 or 1. It starts at 0 in private memory called P-space. One Bit adds that bit to its base turn of 7. Flip saves 1 minus the bit. The saved bit survives when the core resets.",
      prompt: "When will One Bit fire in round 2?", options: ["6", "7", "8"], answer: 2,
      hint: "Read Out in round 1 and add that number to 7.",
      why: "7 + 1 = 8. One Bit fires first on turn 8, just before Ring reads."
    },
    {
      title: "Pass the bit on", opening: 2, end: 4, rule: "Flip", base: 7,
      text: "The bit goes from the Out column to In on the next row. Round 2 began with 1. Subtract it from 1 to get the bit that One Bit will use next.",
      prompt: "Which bit enters round 3?", options: ["0", "1", "2"], answer: 0,
      hint: "Flip saves the opposite bit. Look at Out in round 2.",
      why: "1 − 1 = 0. The shots repeat 7, 8, 7, 8. All four win."
    },
    {
      title: "Start one turn later", opening: 0, end: 4, rule: "Flip", base: 8,
      text: "Keep Flip and move the base from 7 to 8. Now the shots alternate between turns 8 and 9. Ring still writes on turn 7 and reads on turn 8. Check who acts first.",
      prompt: "How many rounds will One Bit win?", options: ["0", "2", "4"], answer: 0,
      hint: "Compare the shot with the read in each round. Ring goes first in round 1.",
      why: "No wins. Every shot arrives after the read. The bit tracks turn order, but cannot fix a late start."
    },
    {
      title: "Win at all three targets", opening: 0, end: 4, rule: "Flip", base: 7,
      text: "Ring writes to 58, 5 and 32 on turns 7, 8 and 9. It reads one turn later. Fixed uses the base turn. Flip adds one on even rounds.",
      prompt: "How many rounds will One Bit win?", options: ["0", "2", "4"], practice: true
    }
  ];

  // Model only the two course programs. Rebuild the launcher and queue
  // for every round. Just the one private bit crosses the boundary.
  function match(target, rule, base) {
    const rounds = [];
    let bit = 0;
    for (let number = 1; number <= 4; number++) {
      const core = Array(80).fill("DAT"), queue = [0], events = [];
      core.splice(0, 6, "MOV", "MOV", "SPL", "SPL", "JMP", "MOV");
      const first = number % 2 ? "Ring" : "One Bit";
      const shot = base + bit, saved = (rule === "Flip" ? 1 : 0) - bit;
      let early = false, last = 0;
      while (queue.length && last < 13) {
        last++;
        const prefix = "Turn " + last + " · ";
        const fire = () => {
          if (last !== shot || !queue.length) return;
          early = !events.length;
          core[target] = "DAT";
          events.push(prefix + "One Bit writes DAT");
        };
        if (first === "One Bit") fire();
        const pc = queue.shift();
        if (pc === target) events.push(prefix + "Ring reads " + core[pc]);
        if (core[pc] === "SPL") {
          queue.push(pc + 1, pc === 2 ? 57 : 31);
        } else if (core[pc] === "MOV") {
          const cell = pc === 0 ? 57 : pc === 1 ? 31 : (pc + 27) % 80;
          core[cell] = "MOV";
          queue.push(pc + 1);
          if (cell === target) events.push(prefix + "Ring writes MOV");
        } else if (core[pc] !== "DAT") throw Error("Unexpected instruction at " + pc);
        if (first === "Ring") fire();
      }
      rounds.push({number, first, bit, shot, saved, events, win: !queue.length, early, last});
      bit = saved;
    }
    return rounds;
  }

  const find = selector => lab.querySelector(selector);
  const each = (selector, fn) => lab.querySelectorAll(selector).forEach(fn);
  let step, stage, target, rule, base, rounds, wins, number, unlocked;
  const limit = () => unlocked ? step.end : step.opening;
  function draw(n) {
    number = Math.min(limit(), Math.max(1, n));
    find("#match").textContent = rule + " · Target " + target + " · Base turn " + base;
    find("tbody").innerHTML = rounds.map(r => {
      const values = r.number <= number ? [r.bit, r.shot, r.saved, r.win ? "Win" : "Tie"] : Array(4).fill("·");
      return "<tr" + (r.number === number ? ' aria-current="true"' : "") +
        '><th scope="row">' + r.number + "</th><td>" + r.first + "</td>" +
        values.map(v => "<td>" + v + "</td>").join("") + "</tr>";
    }).join("");
    const r = rounds[number - 1];
    find("#events").innerHTML = r ?
      "<b>Round " + number + " · Cell " + target + " in order</b>" +
      r.events.map(line => "<span>" + line + "</span>").join("") +
      "<strong>" + (r.win ? "Last Imp stops on turn " : "Both warriors survive turn ") + r.last + ".</strong>" :
      "<b>Where is the gap?</b><span>Ring first · Fire on the copy turn, after MOV.</span>" +
      "<span>One Bit first · Fire on the read turn, before Ring.</span><strong>Predict to reveal all four rounds.</strong>";
    find(".trace-controls").hidden = !number;
    each("[data-move]", button => {
      const back = ["first", "prev"].includes(button.dataset.move);
      button.setAttribute("aria-disabled", back ? number <= 1 : number === limit());
    });
  }
  function answer(index) {
    const correct = step.practice ? Number(step.options[index]) === wins : index === step.answer;
    unlocked = correct || !!step.practice;
    draw(limit());
    let message = correct ? step.why : step.hint;
    if (step.practice) {
      const miss = rounds.find(r => !r.win);
      message = wins + " wins. " + (miss ? "In round " + miss.number + " the shot came " +
        (miss.early ? "before the copy." : "after the read.") : "Every shot lands between the copy and the read.");
    }
    each("[data-choice]", (other, i) => {
      other.setAttribute("aria-pressed", i === index);
      other.classList.toggle("correct", i === index && correct);
    });
    find("#feedback").textContent = (correct ? "Correct. " : "Look again. ") + message;
    find("#next").hidden = !unlocked;
  }
  function load() {
    unlocked = false;
    rounds = match(target, rule, base);
    wins = rounds.filter(r => r.win).length;
    find(".choices").innerHTML = step.options.map((opt, i) =>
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
    target = 58;
    rule = step.rule;
    base = step.base;
    lab.innerHTML = '<div class="progress"><span>Step ' + (n + 1) + ' of 6</span>' +
      '<progress value="' + (n + 1) + '" max="6" aria-label="Experiment progress"></progress><button id="restart">Restart</button></div>' +
      '<div class="experiment"><div class="question"><h2 tabindex="-1">' + step.title + '</h2><p>' + step.text + '</p>' +
      (step.practice ? '<div class="settings">' + picker("rule", "Rule", ["Fixed", "Flip"]) +
        picker("target", "Target", [58, 5, 32]) + picker("base", "Base turn", [6, 7, 8, 9, 10]) +
        '</div><p id="previous"></p>' : "") +
      '</div><div class="trace"><div aria-live="polite" aria-atomic="true"><p id="match"></p>' +
      '<table aria-label="Four rounds, results for One Bit"><thead><tr>' +
      ["Round", "First", "In", "Shot", "Out", "Result"].map(s => '<th scope="col">' + s + '</th>').join("") +
      '</tr></thead><tbody></tbody></table><p class="legend">In and Out show the bit before and after each round.</p>' +
      '<div id="events"></div></div><div class="trace-controls"><button data-move="first">Start</button>' +
      '<button data-move="prev">Previous</button><button data-move="next">Next</button><button data-move="last">Last</button></div>' +
      '</div><div class="console"><div id="prompt">' + step.prompt + '</div>' +
      '<div class="choices" role="group" aria-labelledby="prompt"></div><p id="feedback" role="status"></p></div></div>' +
      '<div class="controls"><button id="prev" class="textlink"' + (!n ? " hidden" : "") + '>Back</button>' +
      '<button id="next" class="button" hidden>' + (step.practice ? "Explain the bit" : "Continue") + ' →</button></div>';
    if (step.practice) {
      find("#rule").value = rule;
      find("#base").value = String(base);
    }
    load();
    if (focus) {
      find("h2").focus({preventScroll: true});
      lab.scrollIntoView({block: "start"});
    }
  }

  lab.addEventListener("change", () => {
    if (!step.practice) return;
    if (unlocked) {
      find("#previous").textContent = "Previous · " + rule + " · Cell " + target + " · Base " + base + " · " + wins + " wins";
    }
    rule = find("#rule").value;
    base = Number(find("#base").value);
    target = Number(find("#target").value);
    load();
  });
  lab.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button || button.getAttribute("aria-disabled") === "true") return;
    const {move, choice} = button.dataset;
    if (move) draw({first: 1, prev: number - 1, next: number + 1, last: limit()}[move]);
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
