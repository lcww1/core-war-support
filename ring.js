(() => {
  "use strict";
  const lab = document.getElementById("ring");
  const steps = [
    {
      title: "Copy across zero", opening: 4, end: 5,
      text: "Three Imps take turns. The queue shows where each will run. A MOV copies itself 27 cells ahead. The first Imp is at 57. Cells run from 0 to 79, so subtract 80 when you cross zero.",
      prompt: "Where does 57 write?", options: ["3", "4", "5"], answer: 1,
      hint: "Start at 57. Add 27, then subtract the number of cells in the core.",
      why: "57 + 27 = 84. Subtract 80 to get 4. The first Imp waits at 58."
    },
    {
      title: "Write far, move one", opening: 5, end: 6,
      text: "On turn 5 the copy at 4 replaces a jump just in time. On turn 6 the second Imp runs MOV there and writes to 31. Each process advances only one cell before going to the back of the queue.",
      prompt: "Where will the second Imp wait?", options: ["5", "31", "32"], answer: 0,
      hint: "The copy travels 27 cells. The process at 4 advances by just one.",
      why: "The second Imp waits at 5. The third is ready at 31. Check the queue for the first Imp."
    },
    {
      title: "Save the first Imp", opening: 6, end: 8,
      text: "After turn 6 the first Imp waits at 58. That cell still holds DAT, which stops a process. On turn 7 the third Imp acts first. It copies its MOV from 31, with the same spacing of 27.",
      prompt: "What runs at 58 on turn 8?", options: ["DAT", "JMP", "MOV"], answer: 2,
      hint: "Read the queue in order. The Imp at 31 writes before the one at 58 reads.",
      why: "31 + 27 = 58. The third Imp replaces DAT with MOV just in time. Choose Next to watch it run."
    },
    {
      title: "A lap and one more cell", opening: 7, end: 10,
      text: "Follow the copies. They go from 57 to 4 to 31 to 58. Three lots of 27 make 81, one more than a lap. After turn 7 the first Imp waits at 58. Give each Imp one more turn.",
      prompt: "Which cell runs on turn 11?", options: ["58", "59", "60"], answer: 1,
      hint: "Three turns give each process one move. Count one cell on from 58.",
      why: "All three move forward one cell. The first Imp is at 59 and the others are at 6 and 33."
    },
    {
      title: "Add one cell to the core", opening: 6, end: 12,
      text: "Keep spacing 27 but use 81 cells. The first Imp now starts at 58 and needs a copy at 59. On turn 7 the third Imp writes from 31. Where does the copy land?",
      prompt: "What runs at 59 on turn 8?", options: ["DAT", "JMP", "MOV"], answer: 0,
      hint: "Add 27 to 31. Does the copy reach 59?",
      why: "The copy lands at 58 again. Cell 59 stays DAT. Choose Last to see how many Imps survive."
    },
    {
      title: "Find three working rings", opening: 6, end: 13,
      text: "Compare the turn 7 copy with the cell the first Imp needs. Short lands before it, Exact hits it and Long goes past. Find a core size for each spacing that keeps all three running.",
      prompt: "How does the turn 7 copy land?", options: ["Short", "Exact", "Long"], practice: true
    }
  ];

  // The two MOVs in the launcher copy cell 5. After the two splits,
  // fetch each instruction afresh, including the former JMP at cell 4.
  function run(size, spacing) {
    const core = Array(size).fill("DAT"), queue = [0], frames = [];
    core.splice(0, 6, "MOV", "MOV", "SPL", "SPL", "JMP", "MOV");
    core[40] = "JMP";
    const seeds = [size + 4 - spacing, 4 + spacing];
    for (let turn = 1; queue.length && turn <= 13; turn++) {
      const pc = queue.shift(), opcode = core[pc];
      let write, effect;
      if (opcode === "SPL") {
        const child = seeds[pc - 2];
        queue.push(pc + 1, child);
        effect = "SPL at " + pc + " starts a child at " + child + ".";
      } else if (opcode === "MOV") {
        const sum = pc + spacing;
        write = pc < 2 ? seeds[pc] : sum % size;
        core[write] = core[pc < 2 ? 5 : pc];
        queue.push((pc + 1) % size);
        effect = pc < 2 ? "Cell " + pc + " copies MOV from 5 to " + write + "." :
          "MOV writes to " + write + ". " + pc + " + " + spacing + (sum >= size ? " − " + size : "") + " = " + write + ".";
      } else if (opcode === "DAT") {
        effect = "DAT at " + pc + " stops this process.";
      } else {
        throw Error("Unexpected ring instruction at " + pc);
      }
      const moves = core.flatMap((op, i) => op === "MOV" ? [i] : []);
      frames.push({turn, pc, opcode, write, effect, queue: queue.slice(), cells: queue.map(n => core[n]), moves});
    }
    const landing = frames[6].write, needed = frames[6].queue[0];
    const result = landing === needed ? "Exact" : landing < needed ? "Short" : "Long";
    const total = "3 × " + spacing + " = " + (3 * spacing) + ". Aim for " + size + " + 1.";
    const why = "Turn 7 writes to " + landing + ". The first Imp needs " + needed + ". " + total + " " +
      (result === "Exact" ? "All three keep going." : "Try Last to see the collapse.");
    return {frames, result, why};
  }

  const find = selector => lab.querySelector(selector);
  const each = (selector, fn) => lab.querySelectorAll(selector).forEach(fn);
  let stage, step, size, spacing, trial, position, unlocked;
  const limit = () => unlocked ? Math.min(step.end, trial.frames.length) : step.opening;
  function diagram(frame) {
    function point(cell, radius) {
      const angle = 2 * Math.PI * cell / size;
      return [125 + radius * Math.sin(angle), 95 - radius * Math.cos(angle)];
    }
    const ticks = Array.from({length: size}, (_, i) => {
      const copy = frame.moves.includes(i);
      return '<path class="' + (copy ? "copy" : "tick") + '" d="M' + point(i, copy ? 59 : 63) +
        'L' + point(i, 70) + '"/>';
    }).join("");
    const nodes = frame.queue.map(i => {
      const [x, y] = point(i, 68), [tx, ty] = point(i, 85);
      return '<circle cx="' + x + '" cy="' + y + '" r="5"/><text x="' + tx + '" y="' + (ty + 4) + '">' + i + '</text>';
    }).join("");
    let arrow = "";
    if (frame.write !== undefined) {
      const from = point(frame.turn <= 2 ? 5 : frame.pc, 55), to = point(frame.write, 55);
      const a = Math.atan2(to[1] - from[1], to[0] - from[0]);
      const tip = [-0.5, 0.5].map(offset => 'M' + to + 'L' +
        [to[0] - 10 * Math.cos(a + offset), to[1] - 10 * Math.sin(a + offset)]).join("");
      arrow = '<path class="arrow" d="M' + from + 'L' + to + tip + '"/>';
    }
    find("#dial").innerHTML = ticks + arrow + nodes;
  }
  function draw(turn) {
    position = Math.max(1, Math.min(turn, limit()));
    const frame = trial.frames[position - 1];
    find("#turn").textContent = "Turn " + position + " · " + size + " cells · Spacing " + spacing;
    diagram(frame);
    find("#action").textContent = frame.effect;
    find("#queue").innerHTML = frame.queue.length ? frame.queue.map((cell, i) =>
      '<div role="img" aria-label="Position ' + (i + 1) + ', cell ' + cell + ', ' + frame.cells[i] +
      '"><b>' + cell + '</b><code>' + frame.cells[i] + '</code></div>').join("") :
      '<strong>Queue empty · all three Imps stopped</strong>';
    each("[data-move]", button => {
      const back = ["first", "prev"].includes(button.dataset.move);
      button.setAttribute("aria-disabled", back ? position === 1 : position === limit());
    });
  }
  function answer(index) {
    const correct = step.practice ? step.options[index] === trial.result : index === step.answer;
    unlocked = correct || !!step.practice;
    draw(step.practice ? 7 : correct && stage === 2 ? 7 : correct && stage === 4 ? 8 : limit());
    const message = step.practice ? trial.why : correct ? step.why : step.hint;
    each("[data-choice]", (other, i) => {
      other.setAttribute("aria-pressed", i === index);
      other.classList.toggle("correct", i === index && correct);
    });
    find("#feedback").textContent = (correct ? "Correct. " : "Look again. ") + message;
    find("#next").hidden = !unlocked;
  }
  function load() {
    unlocked = false;
    trial = run(size, spacing);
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
    spacing = 27;
    size = stage === 4 ? 81 : 80;
    lab.innerHTML = '<div class="progress"><span>Step ' + (n + 1) + ' of 6</span>' +
      '<progress value="' + (n + 1) + '" max="6" aria-label="Experiment progress"></progress><button id="restart">Restart</button></div>' +
      '<div class="experiment"><div class="question"><h2 tabindex="-1">' + step.title + '</h2><p>' + step.text + '</p>' +
      (step.practice ? '<div class="settings">' + picker("spacing", "Spacing", [26, 27, 28]) +
        picker("size", "Core size", [77, 78, 79, 80, 81, 82, 83]) + '</div><p id="previous"></p>' : "") +
      '</div><div class="trace"><div aria-live="polite" aria-atomic="true"><p id="turn"></p>' +
      '<svg id="dial" viewBox="0 0 250 190" aria-hidden="true"></svg><p id="action"></p>' +
      '<p>Process queue · next to run first</p><div id="queue" class="strip"></div></div>' +
      '<div class="trace-controls"><button data-move="first">Start</button><button data-move="prev">Previous</button>' +
      '<button data-move="next">Next</button><button data-move="last">Last</button></div>' +
      '<p class="legend">Count clockwise from the top. Thick marks show MOV, the arrow shows a copy and numbers mark waiting processes.</p>' +
      '</div><div class="console"><div id="prompt">' + step.prompt + '</div>' +
      '<div class="choices" role="group" aria-labelledby="prompt"></div><p id="feedback" role="status"></p></div></div>' +
      '<div class="controls"><button id="prev" class="textlink"' + (!n ? " hidden" : "") + '>Back</button>' +
      '<button id="next" class="button" hidden>' + (step.practice ? "Explain the ring" : "Continue") + ' →</button></div>';
    if (step.practice) {
      find("#size").value = String(size);
      find("#spacing").value = String(spacing);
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
      find("#previous").textContent = "Previous · " + size + " cells · Spacing " + spacing + " · " + trial.result;
    }
    spacing = Number(find("#spacing").value);
    size = Number(find("#size").value);
    load();
  });
  lab.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button || button.getAttribute("aria-disabled") === "true") return;
    const {move, choice} = button.dataset;
    if (move) draw({first: 1, prev: position - 1, next: position + 1, last: limit()}[move]);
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
