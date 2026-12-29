/**
 * Runs in <head> before the page shows: marks a browser that has a profile,
 * so that the home page is the learner's from the start (HomeSwitch,
 * globals.css). In a file of its own because the server writes it into the page.
 */
export const LEARNER_SCRIPT = `try{if(localStorage.getItem("english45.learnerId"))document.documentElement.dataset.learner=""}catch(e){}`;
