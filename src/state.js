/* App state — a single recipient being styled by the sender. */

import { MOOD_TAB, STYLE_TABS } from './data.js';

export const store = {
  /* Screen 2 */
  recipient: {
    name: '',
    identity: '',
    relationship: '',
    occasion: '',
    mood: '',
    permission: false,
    photo: null,          // simulated: 'taken' | 'uploaded'
  },

  /* Screen 5/6 */
  activeTab: null,   // set on arrival from the chosen mood
  activeLook: null,

  /* Send → approve (Screen 7 → 6b) */
  approved: false,
  comment: '',

  /* The pending avatar reaction: { look, tab, sentAt, dueAt }, or null.
     A timestamp, not a timer — see reaction.js for why it lives on the store
     and not inside the screen that started it. */
  sent: null,

  /** Style tabs with the mood's match pulled to the front and made active. */
  tabs() {
    const first = MOOD_TAB[this.recipient.mood] || 'Boho';
    return [first, ...STYLE_TABS.filter(t => t !== first)];
  },

  get firstName() {
    return (this.recipient.name || 'them').trim().split(' ')[0];
  },

  /* "Meera's" once we have a name, "their" before that. Not `firstName + "'s"`
     — firstName falls back to "them", and "them's photo" is not a sentence. */
  get possessive() {
    const n = (this.recipient.name || '').trim().split(' ')[0];
    return n ? `${n}'s` : 'their';
  },

  reset() {
    this.recipient = { name: '', identity: '', relationship: '', occasion: '', mood: '', permission: false, photo: null };
    this.activeTab = null;
    this.activeLook = null;
    this.approved = false;
    this.comment = '';
    this.sent = null;
  },
};
