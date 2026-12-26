(() => {
  "use strict";
  const lab = document.querySelector("#imp");
  const launches = ["JMP $1", "SPL $2", "SPL $3"];
  const steps = [
    {
      title: "Count the runners", launch: 0, opening: 4, end: 4,
      text: "A process is a runner with a next cell to execute. A starts at 0. JMP sends it to 1. Each MOV copies itself one cell ahead and A follows. After four turns, cells 1 to 4 all hold MOV.",
      prompt: "How many Imp processes are alive?", options: ["0", "1", "4"], answer: 1,
      hint: "Count the entries in the queue. A MOV in memory is just an instruction.",
      why: "Four copies, one process. Only A has a place in the queue."
    },
    {
      title: "Who goes first?", launch: 1, opening: 0, end: 1,
      text: "Replace JMP with SPL. This gives A a child called B at cell 2. The queue is a waiting line. A joins at cell 1, then B joins at cell 2. Each warrior still gets one instruction per cycle.",
      prompt: "Who takes Imp’s turn 2?", options: ["A", "B", "Both"], answer: 0,
      hint: "SPL puts the parent in line before the child. Only the front entry runs.",
      why: "A takes turn 2. B waits for turn 3. After its turn a surviving process goes to the back."
    },
    {
      title: "Two places in the queue", launch: 1, opening: 1, end: 3,
      text: "B is waiting for cell 2, which holds DAT. Running DAT stops a process. A goes first, running MOV at 1 on turn 2. Both processes read the same memory. Will cell 2 still hold DAT when B gets there?",
      prompt: "What does B run on turn 3?", options: ["DAT", "SPL", "MOV"], answer: 2,
      hint: "Use Next to reach turn 2. Read cell 2 again after A writes to it.",
      why: "After turn 2 the queue reads B at 2, A at 2. B finds A’s fresh MOV on turn 3. Step back once to see both at cell 2."
    },
    {
      title: "Twice as fast?", launch: 1, opening: 3, end: 6,
      text: "After turn 3, B has written MOV to 3. A is still at 2. Take turns from the front of the queue. A solo Imp would reach cell 6 on turn 6.",
      prompt: "Furthest MOV cell after turn 6?", options: ["4", "5", "6"], answer: 0,
      hint: "Follow each write. If a cell already holds MOV, copying there adds no distance.",
      why: "B writes to 3 and 4. A repeats both writes. This is concurrency. Both processes make progress, but only one runs each turn."
    },
    {
      title: "Move B one cell", launch: 2, opening: 2, end: 6,
      text: "Change SPL $2 to SPL $3. A still writes to 2 on turn 2. B now runs DAT at 3 on turn 3 and stops. A gets every remaining turn. How far does the team get?",
      prompt: "Furthest MOV cell after turn 6?", options: ["4", "5", "6"], answer: 1,
      hint: "After B stops, A starts turn 4 at cell 2. Give it one move on each of turns 4, 5 and 6.",
      why: "A reaches 5. The solo launch reaches 6, the pair reaches 4. Losing B frees turns for A."
    },
    {
      title: "Can you save Clock?", launch: 1, opening: 0,
      text: "Clock is a second program. Its DJN counts down once after each Imp turn. Write MOV to cell 8 by the last tick and Clock runs it. Otherwise Clock moves to 9 and runs DAT next turn. Try all three launches with nine ticks.",
      prompt: "What will Clock do?", options: ["Copy", "Stop"]
    }
  ];

  // Bounded to these two listings. Stop at Clock’s first MOV or DAT.
  // Store the queue separately from the cells, including duplicate addresses.
  function run(launch, ticks) {
    const cells = Array(10).fill("DAT");
    cells[0] = launch ? "SPL" : "JMP";
    cells[1] = "MOV";
    cells[8] = "DJN";
    const queue = [{ name: "A", cell: 0 }];
    const frames = [];
    function record(action, clock, destination) {
      frames.push({ cells: cells.slice(), queue: queue.slice(), action, clock, destination });
    }
    record("A starts at cell 0. Cell 1 holds the first MOV.", "Clock at 8 · " + ticks + " ticks left");
    for (let turn = 1; turn <= ticks + 1; turn++) {
      const {name, cell} = queue.shift();
      let action, destination;
      switch (cells[cell]) {
        case "JMP":
          queue.push({name, cell: 1});
          action = "A jumps to 1. There is still one process.";
          break;
        case "SPL":
          queue.push({name, cell: 1}, {name: "B", cell: launch + 1});
          action = "A queues its next cell first. B joins behind A.";
          break;
        case "MOV":
          destination = cell + 1;
          action = name + " copies MOV from " + cell + " to " + destination + ".";
          if (cells[destination] === "MOV") action += " That cell already held MOV.";
          cells[destination] = "MOV";
          queue.push({name, cell: destination});
          break;
        case "DAT":
          action = name + " runs DAT at " + cell + " and stops. A runs next.";
          break;
      }
      // Once the counter expires Clock is already at 9, even if 8 changes.
      if (turn > ticks) {
        record(action, "Clock runs DAT at 9 and stops.", destination);
        return {frames, saved: false};
      }
      if (cells[8] === "MOV") {
        cells[9] = "MOV";
        record(action, "Clock runs MOV at 8 and copies to 9.", destination);
        return {frames, saved: true};
      }
      record(action, turn === ticks ? "Clock moves to 9 · time is up" :
        "Clock at 8 · " + (ticks - turn) + " ticks left", destination);
    }
  }

  const find = selector => lab.querySelector(selector);
  const each = (selector, fn) => lab.querySelectorAll(selector).forEach(fn);
  let stage, step, launch, ticks, trial, turn, completed;
  const limit = () => step.end ?? (completed ? trial.frames.length - 1 : 0);
  function draw(t) {
    turn = Math.min(limit(), Math.max(0, t));
    const frame = trial.frames[turn];
    const count = stage === 5 ? 10 : 8;
    find("#listing").textContent = "0   " + launches[launch] + "     1   MOV.I $0, $1";
    find("#turn").textContent = turn ? "After turn " + turn : "Before turn 1";
    find("#cells").innerHTML = frame.cells.slice(0, count).map((op, cell) => {
      const names = frame.queue.filter(p => p.cell === cell).map(p => p.name).join(" ");
      const marked = cell === frame.destination;
      return '<div role="img" aria-label="Cell ' + cell + ', ' + op + ' ' + names +
        (marked ? '. Written by Imp this turn.' : '') + '" class="' + op + (marked ? " written" : "") +
        '"><small>' + cell + '</small><b>' + op + '</b><span>' + names + '</span></div>';
    }).join("");
    find("#order").textContent = frame.queue.map(p => p.name + " at " + p.cell).join(" → ");
    find("#action").textContent = frame.action;
    find("#clock").textContent = stage === 5 ? frame.clock : "";
    each("[data-move]", button => {
      const back = ["first", "prev"].includes(button.dataset.move);
      button.setAttribute("aria-disabled", back ? turn === 0 : turn === limit());
    });
  }

  function answer(index) {
    const practice = stage === 5;
    const correct = index === (practice ? (trial.saved ? 0 : 1) : step.answer);
    completed = true;
    if (correct || practice) draw(limit());
    let message = correct ? step.why : step.hint;
    if (practice) message = trial.saved ?
      "Clock copies on turn " + limit() + ". Both survive 20 turns and tie." :
      "Clock stops in cell 9 on turn " + limit() + ". Imp wins.";
    each("[data-choice]", (other, i) => {
      other.setAttribute("aria-pressed", i === index);
      other.classList.toggle("correct", i === index && correct);
    });
    find("#feedback").textContent = (correct ? "Correct. " : "Look again. ") + message;
    find("#next").hidden = !correct && !practice;
  }

  function picker(id, title, values, selected) {
    return '<label>' + title + ' <select id="' + id + '">' + values.map((v, i) =>
      '<option value="' + i + '"' + (v === selected ? ' selected' : '') + '>' + v + '</option>').join("") + '</select></label>';
  }
  function openStep(n, focus = true) {
    stage = n;
    step = steps[n];
    launch = step.launch;
    ticks = 9;
    completed = false;
    trial = run(launch, ticks);
    const practice = n === 5;
    lab.innerHTML = '<div class="progress"><span>Step ' + (n + 1) + ' of 6</span>' +
      '<progress value="' + (n + 1) + '" max="6" aria-label="Experiment progress"></progress><button id="restart">Restart</button></div>' +
      '<div class="experiment"><div class="question"><h2 tabindex="-1">' + step.title + '</h2><p>' + step.text + '</p>' +
      (practice ? '<div class="settings">' + picker("launch", "Launch", launches, launches[launch]) +
        picker("ticks", "Clock ticks", [7, 8, 9, 10, 11, 12, 13], ticks) + '</div><p id="previous"></p>' : "") +
      '</div><div class="trace"><code id="listing"></code><p id="turn"></p>' +
      '<div id="cells" class="' + (practice ? "wide" : "") + '"></div>' +
      '<div role="status" aria-atomic="true"><p>Imp queue · front to back</p><b id="order"></b>' +
      '<p id="action"></p><p id="clock"></p></div><div class="trace-controls">' +
      '<button data-move="first">Start</button><button data-move="prev">Previous</button>' +
      '<button data-move="next">Next</button><button data-move="last">Last</button></div>' +
      '<p class="legend">' + (practice ? "Predict first, then replay. What is the shortest deadline each launch can meet?" :
        "Letters mark waiting processes. A heavy outline shows where Imp just wrote.") +
      '</p></div><div class="console"><div id="prompt">' + step.prompt + '</div>' +
      '<div class="choices" role="group" aria-labelledby="prompt">' +
      step.options.map((opt, i) => '<button aria-pressed="false" data-choice="' + i + '">' + opt + '</button>').join("") +
      '</div><p id="feedback" role="status"></p></div></div>' +
      '<div class="controls"><button id="prev" class="textlink"' + (!n ? " hidden" : "") + '>Back</button>' +
      '<button id="next" class="button" hidden>' + (practice ? "Explain the race" : "Continue") + ' →</button></div>';
    draw(step.opening);
    if (focus) {
      find("h2").focus({preventScroll: true});
      lab.scrollIntoView({block: "start"});
    }
  }
  lab.addEventListener("change", () => {
    if (stage !== 5) return;
    if (completed) {
      find("#previous").textContent = "Previous · " + launches[launch] + " · " + ticks + " ticks · " +
        (trial.saved ? "copied" : "stopped");
    }
    launch = find("#launch").selectedIndex;
    ticks = Number(find("#ticks").selectedOptions[0].textContent);
    trial = run(launch, ticks);
    completed = false;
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
    if (move) draw({first: 0, prev: turn - 1, next: turn + 1, last: limit()}[move]);
    else if (choice !== undefined) answer(Number(choice));
    else if (button.id === "restart") openStep(0);
    else if (button.id === "prev") openStep(stage - 1);
    else if (button.id === "next" && stage < 5) openStep(stage + 1);
    else if (button.id === "next") {
      const proof = document.getElementById("proof");
      proof.open = true;
      proof.querySelector("summary").focus();
      proof.scrollIntoView();
    }
  });
  openStep(0, false);
})();
