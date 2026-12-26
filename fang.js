(() => {
  "use strict";
  const lab = document.getElementById("fang");
  const steps = [
    {
      title: "Where will Fang throw next?", opening: 4, end: 6,
      text: "A pointer in cell 0 tells Fang where to write a jump trap. It starts at 7. Fang adds 11 before each throw. On turn 4 it writes the first trap at 18. Five turns later it throws again.",
      prompt: "Which cell gets the second trap?", options: ["18", "22", "29"], answer: 2,
      hint: "The first throw already used 18. Add the stride once more.",
      why: "18 + 11 = 29. Fang reads the pointer to decide where to write. This is indirect addressing."
    },
    {
      title: "Aim the jump", opening: 6, end: 8,
      text: "Fang wants any process that runs the jump at 29 to go to a pit at cell 1. A jump counts from its own address. Add the signed distance to 29 to reach 1.",
      prompt: "Which distance belongs in JMP?", options: ["−28", "−29", "+1"], answer: 0,
      hint: "Count backwards from 29 to 1. A jump of −29 would land at 0.",
      why: "29 − 28 = 1. Fang prepares JMP −28 on turn 8, then copies it to 29 on turn 9."
    },
    {
      title: "Who gets there first?", opening: 8, end: 9,
      text: "Imp starts at 21. Each MOV copies itself one cell ahead and Imp follows. After eight turns, Imp is ready to run cell 29. Fang acts first on turn 9. It writes its jump at 29, then Imp reads that cell.",
      prompt: "What does Imp run on turn 9?", options: ["MOV", "JMP", "SPL"], answer: 1,
      hint: "Read cell 29 after Fang’s write. Imp uses whatever is there now.",
      why: "Imp runs the new JMP and heads to cell 1. The queue shows the address Imp will run next."
    },
    {
      title: "Whose processes are they?", opening: 9, end: 11,
      text: "Imp jumps to Fang’s pit at 1. It runs SPL, which starts a child. The parent continues at 2 and the child waits at 1. A warrior gets one instruction each turn, however many processes it has.",
      prompt: "Whose queue holds the two processes?", options: ["Fang", "Imp", "Both"], answer: 1,
      hint: "The pit belongs to Fang’s program. Which warrior took the turn that started the child?",
      why: "Both belong to Imp. The parent runs Fang’s ADD next. Choose Next to see both warriors change the same pointer."
    },
    {
      title: "Move Imp back one cell", opening: 8, end: 10,
      text: "Restart Imp at 20. On turn 9, Fang writes JMP at 29. Imp now runs MOV at 28 and copies itself one cell ahead. On turn 10 Imp runs cell 29.",
      prompt: "What does Imp run on turn 10?", options: ["MOV", "JMP", "SPL"], answer: 0,
      hint: "Imp writes after Fang on turn 9. What is left in cell 29?",
      why: "Imp runs MOV. Step back to turn 9. Fang writes the trap and Imp erases it on the same turn."
    },
    {
      title: "Catch Imp on turn 9", opening: 8, end: 14,
      text: "Try starts 20, 21 and 22 with stride 11. Erase means Imp replaces the jump. Trap means Imp runs it. Past means Imp has already passed it. Can you catch Imp with each stride?",
      prompt: "What happens to the second trap?", options: ["Erase", "Trap", "Past"], practice: true
    }
  ];

  // Model only these 14 turns. Each queue selects a process. Both warriors
  // share the pointer, the jump template and all cells in the arena.
  function run(stride, start) {
    const core = Array(800).fill("DAT");
    core.splice(0, 8, "DAT", "SPL", "ADD", "MOV", "SUB", "MOV", "JMP", "JMP");
    core[start] = "MOV";
    const jumps = new Map(), fangQueue = [2], impQueue = [start], frames = [];
    let pointer = 7, distance = 0, aim;
    function act(queue) {
      const pc = queue.shift();
      let next = pc + 1, op, effect, write;
      switch (pc) {
        case 1:
          queue.push(2, 1);
          return {pc, op: "SPL.B", effect: "Parent goes to 2, child to 1."};
        case 2:
          pointer += stride;
          op = "ADD.AB";
          effect = "Pointer moves to " + pointer + ".";
          break;
        case 3:
        case 4:
          distance = pc === 3 ? 1 : distance - pointer;
          op = pc === 3 ? "MOV.A" : "SUB.BA";
          effect = "Jump distance becomes " + distance + ".";
          break;
        case 5:
          write = pointer;
          core[write] = "JMP";
          jumps.set(write, distance);
          op = "MOV.I";
          effect = "Writes JMP " + distance + " at " + write + ".";
          break;
        case 6:
          next = 2;
          op = "JMP.B";
          effect = "Jumps back to 2.";
          break;
        default:
          if (core[pc] === "JMP") {
            next = pc + jumps.get(pc);
            op = "JMP.B";
            effect = "Jumps to the pit at " + next + ".";
          } else {
            write = next;
            core[write] = "MOV";
            op = "MOV.I";
            effect = "Copies MOV to " + write + ".";
          }
      }
      queue.push(next);
      return {pc, op, effect, write};
    }
    for (let turn = 1; turn <= 14; turn++) {
      const fang = act(fangQueue), imp = act(impQueue);
      if (turn <= 9) aim = pointer;
      frames.push({turn, fang, imp, pointer, aim, cells: core.slice(aim - 2, aim + 3), queue: impQueue.slice()});
    }
    const arrival = frames[8].imp.pc;
    if (arrival === aim) return {frames, result: "Trap", reveal: 10,
      why: "Imp runs JMP at " + aim + " on turn 9. It splits at 1 on turn 10."};
    const erased = frames.slice(8).find(f => f.imp.write === aim);
    if (erased) return {frames, result: "Erase", reveal: erased.turn + 1,
      why: "Imp writes MOV at " + aim + " on turn " + erased.turn + " and runs it on turn " + (erased.turn + 1) + "."};
    return {frames, result: "Past", reveal: 9,
      why: "Imp is already at " + arrival + " when Fang writes behind it at " + aim + "."};
  }

  const find = selector => lab.querySelector(selector);
  const each = (selector, fn) => lab.querySelectorAll(selector).forEach(fn);
  let stage, step, stride, start, trial, position, unlocked;
  const limit = () => unlocked ? step.end : step.opening;
  function draw(turn) {
    position = Math.max(1, Math.min(turn, limit()));
    const frame = trial.frames[position - 1];
    find("#turn").textContent = "Turn " + position + " · Stride " + stride + " · Imp from " + start;
    for (const name of ["fang", "imp"]) {
      const action = frame[name];
      find("#" + name + "-move code").textContent = action.pc + " " + action.op;
      find("#" + name + "-move span").textContent = action.effect;
    }
    find("#pointer").textContent = "After both moves · Pointer = " + frame.pointer;
    find("#memory").innerHTML = frame.cells.map((op, i) => {
      const cell = frame.aim + i - 2;
      return '<div role="img" aria-label="Cell ' + cell + ', ' + op + (i === 2 ? ', target' : '') +
        '" class="' + (i === 2 ? "landing" : "") + '"><b>' + cell + '</b><code>' + op + '</code></div>';
    }).join("");
    find("#queue").textContent = frame.queue.join(" → ");
    each("[data-move]", button => {
      const back = ["first", "prev"].includes(button.dataset.move);
      button.setAttribute("aria-disabled", back ? position === 1 : position === limit());
    });
  }
  function answer(index) {
    const correct = step.practice ? step.options[index] === trial.result : index === step.answer;
    unlocked = correct || !!step.practice;
    draw(step.practice ? trial.reveal : stage === 3 && correct ? 10 : limit());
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
    trial = run(stride, start);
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
    stride = 11;
    start = stage === 4 ? 20 : 21;
    lab.innerHTML = '<div class="progress"><span>Step ' + (n + 1) + ' of 6</span>' +
      '<progress value="' + (n + 1) + '" max="6" aria-label="Experiment progress"></progress><button id="restart">Restart</button></div>' +
      '<div class="experiment"><div class="question"><h2 tabindex="-1">' + step.title + '</h2><p>' + step.text + '</p>' +
      (step.practice ? '<div class="settings">' + picker("stride", "Stride", [11, 12, 13]) +
        picker("start", "Imp starts at", [20, 21, 22, 23, 24, 25, 26]) + '</div><p id="previous"></p>' : "") +
      '</div><div class="trace"><div aria-live="polite" aria-atomic="true"><p id="turn"></p>' +
      '<div class="move" id="fang-move"><b>1 · Fang</b><code></code><span></span></div>' +
      '<div class="move" id="imp-move"><b>2 · Imp</b><code></code><span></span></div>' +
      '<p id="pointer"></p><div id="memory" class="strip"></div>' +
      '<p>Imp queue · next address first</p><b id="queue"></b></div>' +
      '<div class="trace-controls"><button data-move="first">Start</button><button data-move="prev">Previous</button>' +
      '<button data-move="next">Next</button><button data-move="last">Last</button></div>' +
      '<p class="legend">The outline follows Fang’s target, then stays on the second target. Both warriors survive all 14 turns.</p>' +
      '</div><div class="console"><div id="prompt">' + step.prompt + '</div>' +
      '<div class="choices" role="group" aria-labelledby="prompt"></div><p id="feedback" role="status"></p></div></div>' +
      '<div class="controls"><button id="prev" class="textlink"' + (!n ? " hidden" : "") + '>Back</button>' +
      '<button id="next" class="button" hidden>' + (step.practice ? "Explain the trap" : "Continue") + ' →</button></div>';
    if (step.practice) find("#start").value = String(start);
    load();
    if (focus) {
      find("h2").focus({preventScroll: true});
      lab.scrollIntoView({block: "start"});
    }
  }

  lab.addEventListener("change", () => {
    if (!step.practice) return;
    if (unlocked) {
      find("#previous").textContent = "Previous · Stride " + stride + " · Imp " + start + " · " + trial.result;
    }
    stride = Number(find("#stride").value);
    start = Number(find("#start").value);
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
