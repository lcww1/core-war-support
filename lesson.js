// A guided reading of the seed-42 recordings, not a second Redcode engine.
// Checkpoints correspond to IntroLesson.swift and IntroLessonTests.swift.
const lab = document.getElementById("lab");
const steps = [
  {
    name: "Imp’s first move", title: "Where will Imp write?",
    text: "Imp starts at cell 4291. Its only instruction copies itself one cell ahead. On its next turn, Imp runs whatever is in that cell.",
    code: "MOV.I   $0, $1", detail: "Copy this instruction one cell ahead",
    prompt: "Choose the destination cell", choices: ["4290", "4291", "4292"], answer: 2,
    feedback: ["That’s one cell back. Try moving forward from 4291.", "That’s where Imp starts. Add one to 4291.", "Yes. Imp writes a copy to 4292. Will it always get to run its next copy?"],
    next: "Follow Dwarf"
  },
  {
    name: "Dwarf’s pointer", title: "Where is the next trap?",
    text: "Dwarf writes a stop instruction called DAT every three turns. The first target is cell 3420. Each time around the loop, Dwarf adds four to the target.",
    code: "ADD.AB  #4, $3", detail: "Increase the pointer by four",
    prompt: "Choose Dwarf’s second target", choices: ["3416", "3424", "3420"], answer: 1,
    feedback: ["3416 holds the pointer. Start from the first target, 3420.", "Right. 3420 + 4 = 3424. Now jump ahead to the three turns that decide the battle.", "That was the first target. Add four more."],
    next: "Replay the deciding turns"
  },
  {
    name: "Stride 4 · Turn 1 of 3", title: "Imp makes a copy",
    text: "Imp has reached 6907. It copies its instruction into 6908. That is the cell it will run next. But Dwarf has a turn first.",
    code: "MOV.I   $0, $1", detail: "Cell 6908 · Written by Imp", prompt: "Cycle 2616 · Imp writes", next: "Take Dwarf’s turn"
  },
  {
    name: "Stride 4 · Turn 2 of 3", title: "Dwarf gets there in time",
    text: "Dwarf replaces the copy in 6908 with DAT. Writing DAT doesn’t stop anything. A process stops when it runs DAT.",
    code: "DAT", detail: "Cell 6908 · Written by Dwarf", prompt: "Cycle 2617 · Dwarf writes", next: "Take Imp’s turn"
  },
  {
    name: "Stride 4 · Turn 3 of 3", title: "Dwarf wins at cycle 2,617",
    text: "Imp runs the new instruction in 6908 and loses its only process. Go back two turns and watch who writes last.",
    code: "DAT", detail: "Cell 6908 · Imp stops", prompt: "Cycle 2617 · Imp runs DAT", next: "Change one digit"
  },
  {
    name: "A second run", title: "What if Dwarf steps by five?",
    text: "Keep both starting cells and the order of play. Change only the distance between Dwarf’s traps. Will Dwarf still catch Imp?",
    code: "ADD.AB  #4, $3", detail: "Same starting cells · Same turn order", prompt: "Choose the new step size",
    editStride: true, choices: ["#4", "#5"], answer: 1,
    feedback: ["Four repeats the original win. Change the step to five.", "Now the first target is 3421. Let’s see who reaches whom first."],
    next: "Replay with a step of five"
  },
  {
    name: "Stride 5 · Turn 1 of 3", title: "Imp reaches Dwarf",
    text: "With a step of five, Dwarf misses. Imp gets all the way around the ring to Dwarf’s first instruction. It replaces ADD with its own MOV.",
    code: "MOV.I   $0, $1", detail: "Cell 3413 · Written by Imp", prompt: "Cycle 7121 · Imp writes", next: "Take Dwarf’s turn"
  },
  {
    name: "Stride 5 · Turn 2 of 3", title: "Dwarf runs Imp’s code",
    text: "Dwarf returns to the start of its loop, but ADD has gone. Now it copies MOV to 3414. Which instruction will Imp find at 3413?",
    code: "MOV.I   $0, $1", detail: "Cell 3413 · Dwarf copies to 3414", prompt: "Cycle 7122 · Dwarf runs MOV", next: "Take Imp’s turn"
  },
  {
    name: "Cycle 7122 · Turn 3 of 3", title: "Two processes run the same code",
    text: "Imp also copies MOV from 3413 to 3414. Both processes are about to run the same cell again. Does Dwarf still count as alive?",
    code: "MOV.I   $0, $1", detail: "Cell 3413 · Imp copies to 3414", prompt: "Who survives at the cycle limit?",
    choices: ["Dwarf", "Both", "Imp"], answer: 1,
    feedback: ["Imp is running MOV too. What would stop it?", "Yes. They both run MOV, so both processes stay alive.", "Dwarf lost its original code, but its process is still running MOV."],
    next: "Check the score"
  },
  {
    name: "Final score", title: "A tie at 80,000 cycles",
    text: "Both processes keep copying until time runs out. Dwarf’s original instructions have gone, but its process is alive. The score counts surviving processes for each warrior.",
    code: "#4    →    #5", detail: "Dwarf wins    →    Both survive", prompt: "One digit changed", next: "Why does five miss?"
  }
];

const answers = [];
function show(index, moveFocus = true) {
  const step = steps[index];
  const final = index === steps.length - 1;
  const solved = !step.choices || answers[index] === step.answer;
  lab.innerHTML = `
    <div class="progress"><span>Step ${index+1} of ${steps.length}</span>
      <progress value="${index+1}" max="${steps.length}" aria-label="Lesson progress"></progress>
      <button type="button" id="restart" ${index === 0 && answers[0] == null ? "hidden" : ""}>Restart</button>
    </div>
    <div class="experiment">
      <div>
        <p class="label">${step.name}</p>
        <h3 tabindex="-1">${step.title}</h3>
        <p>${step.text}</p>
      </div>
      <div class="console">
        <code>${step.code}</code><p>${step.detail}</p>
        <strong id="prompt">${step.prompt}</strong>
        ${step.choices ? '<div role="group" aria-labelledby="prompt" class="choices">'+step.choices.map(v=>'<button type="button">'+v+'</button>').join("")+'</div>' : ""}
        <p role="status" id="feedback"></p>
      </div>
    </div>
    <div class="controls">
      <button type="button" id="prev" ${index === 0 ? "hidden" : ""}>← Back</button>
      <button type="button" class="button" id="next" ${solved ? "" : "hidden"}>${step.next} <span aria-hidden="true">→</span></button>
    </div>`;
  const get = (s) => lab.querySelector(s);
  const next = get("#next");
  get("#restart").onclick = () => { answers.length = 0; show(0); };
  get("#prev").onclick = () => show(index - 1);
  next.onclick = () => {
    if (!final) return show(index + 1);
    const math = document.getElementById("math");
    math.open = true;
    location.hash = "math";
    math.querySelector("summary").focus();
    math.scrollIntoView({block:"start"});
  };
  if (step.choices) {
    const buttons = lab.querySelectorAll(".choices button");
    function select(n) {
      answers[index] = n;
      if (step.editStride) get("code").textContent = step.code.replace("#4", step.choices[n]);
      const correct = n === step.answer;
      buttons.forEach((button, i) => {
        button.setAttribute("aria-pressed", i === n ? "true" : "false");
        button.classList.toggle("correct", i === n && correct);
      });
      get("#feedback").textContent = step.feedback[n];
      next.hidden = !correct;
      get("#restart").hidden = false;
    }
    buttons.forEach((button, i) => button.onclick = () => select(i));
    if (answers[index] != null) select(answers[index]);
  }
  if (moveFocus) {
    get("h3").focus({preventScroll:true});
    lab.scrollIntoView({block:"nearest"});
  }
}
show(0, false);

// Native controls remain available if JS is disabled, or playback fails.
const film = document.querySelector("video");
const play = document.querySelector(".play");
film.controls = false;
play.hidden = false;
play.onclick = () => {
  film.controls = true;
  play.hidden = true;
  film.focus();
  film.play().catch(() => document.querySelector(".description").open = true);
};
function revealMath() {
  if (location.hash === "#math") document.getElementById("math").open = true;
}
window.addEventListener("hashchange", revealMath);
revealMath();
