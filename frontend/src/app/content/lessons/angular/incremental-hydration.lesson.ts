import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'incremental-hydration',
  title: 'Incremental Hydration',
  level: 'advanced',
  minutes: 15,
  summary: 'Leaving parts of the page as static HTML and loading their code only when needed: the hydrate triggers on @defer, nesting and the right choice.',

  definition: [
    'With incremental hydration, the server renders the content of a `@defer` block completely, but its JavaScript is loaded only when a `hydrate` trigger fires.',
  ],
  why: [
    'With full hydration, the browser loads the code for everything on the page, even for a footer that nobody touches. That delays the usability of the important parts.',
  ],
  internals: [
    'Triggers: `hydrate on idle`, `viewport`, `interaction`, `hover`, `immediate`, `timer(...)`, as well as `hydrate when condition` and `hydrate never`.',
    'The content is visible from the beginning, unlike with a normal `@defer`, in which only the placeholder is delivered.',
    'The `hydrate` triggers count only for the first display from the server. If the user navigates to the page within the application, the normal triggers such as `on viewport` count.',
    'Both can be combined: `@defer (on viewport; hydrate on interaction)`.',
    'If a nested block is triggered, the surrounding ones are hydrated first, from the outside to the inside.',
    'Events are recorded and replayed. Event replay is included in it.',
    'Since Angular 22, this is active with `provideClientHydration()`. `withIncrementalHydration()` is deprecated, and `withNoIncrementalHydration()` switches it off.',
  ],
  syntax: [
    {
      title: 'Triggers',
      level: 'beginner',
      language: 'html',
      code: `@defer (hydrate on viewport) { <app-reviews /> } @placeholder { <div class="reviews-space"></div> }

@defer (hydrate on interaction) { <app-size-table /> }

@defer (on viewport; hydrate on hover) { <app-recommendations /> } @placeholder { <div class="space"></div> }

@defer (hydrate when loggedIn()) { <app-account-menu /> }

@defer (hydrate never) { <app-footer /> }`,
    },
  ],
  examples: [
    {
      title: 'A product page',
      level: 'beginner',
      language: 'html',
      filename: 'product-page.html',
      code: `<app-buy-box [product]="product()" />

@defer (hydrate on viewport) {
  <app-image-gallery [images]="product().images" />
} @placeholder { <div class="gallery-space"></div> }

@defer (hydrate on interaction) {
  <app-reviews [productId]="product().id" />
} @placeholder { <div class="reviews-space"></div> }

@defer (hydrate never) {
  <app-legal-notes />
}`,
      output: `Loaded at the start:             buy box
When the gallery is visible:     image-gallery
On the first click in reviews:   reviews, then the click is executed
Never:                           legal-notes (remains static HTML)`,
      steps: [
        'All parts are visible from the beginning, since the server has rendered them.',
        'The buy box is important and is hydrated immediately.',
        'The first click on a review loads the code and then has its effect. The user notices only a short delay.',
        'The code for legal notes is never loaded when entering through this page.',
      ],
    },
    {
      title: 'Both kinds of visits',
      level: 'intermediate',
      language: 'typescript',
      filename: 'article.ts',
      code: `import { Component, input } from '@angular/core';

@Component({ selector: 'app-comments', template: \`<button type="button" (click)="like()">Like</button>\` })
export class Comments { readonly articleId = input.required<string>(); protected like(): void {} }

@Component({
  selector: 'app-article',
  imports: [Comments],
  template: \`
    <article><h1>Title</h1></article>
    @defer (on viewport; prefetch on idle; hydrate on interaction) {
      <app-comments [articleId]="id()" />
    } @placeholder (minimum 300ms) {
      <p class="comments-space">Comments follow here</p>
    }
  \`,
})
export class Article { readonly id = input.required<string>(); }`,
      output: `Entry through the address (SSR):  comments are in the HTML, the code is loaded on interaction
Navigation in the application:    first the placeholder, the comments appear when it becomes visible`,
      steps: [
        'The `hydrate` trigger applies only if the HTML comes from the server.',
        'When navigating within the application, there is no finished HTML, so the normal triggers decide.',
        'The placeholder needs the same space as the content, so that nothing jumps.',
      ],
    },
    {
      title: 'Nesting, dependencies and limits',
      level: 'advanced',
      language: 'typescript',
      filename: 'dashboard.ts',
      code: `import { Component, Service, inject, input, signal } from '@angular/core';

@Service()
export class Cart { readonly count = signal(0); }

@Component({ selector: 'app-row', template: \`<button type="button" (click)="cart.count.set(cart.count() + 1)">Add {{ name() }}</button>\` })
export class Row { readonly name = input.required<string>(); protected readonly cart = inject(Cart); }

@Component({
  selector: 'app-shelf',
  imports: [Row],
  template: \`
    <h2>{{ title() }}</h2>
    @defer (hydrate on interaction) { <app-row name="lamp" /> }
    @defer (hydrate on hover) { <app-row name="desk" /> }
  \`,
})
export class Shelf { readonly title = input.required<string>(); }

@Component({
  selector: 'app-dashboard',
  imports: [Shelf],
  template: \`
    <p>Cart: {{ cart.count() }}</p>
    @defer (hydrate on viewport) { <app-shelf title="Sale" /> }
  \`,
})
export class Dashboard { protected readonly cart = inject(Cart); }`,
      output: `Click on "Add lamp" before anything is hydrated:
  1. app-shelf is loaded and hydrated (surrounding block)
  2. the block with app-row "lamp" is hydrated
  3. the click is executed, "Cart: 1" appears
The block with "desk" remains static.`,
      steps: [
        'A block can only be hydrated if everything around it is. Angular takes care of the order.',
        'All blocks belong to the same application: the cart service is common, and the number at the top is updated.',
        'If the state of a block changes before its hydration, for example through an input, its trigger is not fired by this. Displayed content can thus be outdated. Use `hydrate when` for such cases.',
        'Very small blocks are not worthwhile, since each one costs a request.',
      ],
    },
  ],
  lineByLine: [
    { code: 'hydrate on viewport', note: 'Loads the code when the content becomes visible.' },
    { code: 'hydrate on interaction', note: 'Loads on the first click or keystroke and then replays it.' },
    { code: 'hydrate never', note: 'Stays static until navigation.' },
    { code: 'on viewport; hydrate on ...', note: 'Separate rules for navigation and first entry.' },
  ],
  realWorld: [
    'Product and article pages with much content below the visible area.',
    'Landing pages on which almost only text is displayed.',
    'Comment areas and recommendations.',
  ],
  mistakes: [
    { mistake: 'Marking everything above the fold with `hydrate on viewport`.', fix: 'It fires immediately and only adds requests.' },
    { mistake: 'No normal trigger beside it.', fix: 'Without one, `on idle` applies on navigation. State it deliberately.' },
    { mistake: 'Using it without SSR.', fix: 'Without HTML from the server, the `hydrate` triggers have no effect.' },
    { mistake: '`hydrate never` for something with links or buttons of the application.', fix: 'They do not react. Normal links with `href` still work as a full page load.' },
  ],
  bestPractices: [
    'First measure which components contribute the most JavaScript.',
    'Hydrate the most important action of the page immediately.',
    '`interaction` for rarely used, `viewport` for probable parts.',
    'Reserve space in placeholders.',
    'Test on a slow device with a slow network.',
  ],
  interview: [
    { level: 'beginner', question: 'What is incremental hydration?', answer: 'The server delivers the whole page as HTML, but certain areas become interactive only when they are needed, for example when they become visible or are clicked. Their JavaScript is also loaded only then. The start is therefore faster.' },
    { level: 'beginner', question: 'What is the difference between @defer (on viewport) and @defer (hydrate on viewport)?', answer: 'With the first, the server delivers only the placeholder, and the content is created when it becomes visible. With the second, the server renders the actual content, and it is visible immediately. Only its code is loaded when it becomes visible.' },
    { level: 'intermediate', question: 'When do hydrate triggers have an effect and when do they not?', answer: 'Only for the first display, when the HTML comes from the server. If the user navigates within the application, the content is created in the browser, and the normal triggers of the `@defer` block apply. Therefore, both are usually stated.' },
    { level: 'intermediate', question: 'What happens when a user clicks in an area that is not hydrated yet?', answer: 'With `hydrate on interaction`, the click is recorded, the surrounding blocks and then this one are loaded and hydrated, and afterwards the click is executed. The user sees a slight delay but loses nothing.' },
    { level: 'advanced', question: 'How do you decide which trigger fits which area?', answer: 'By two questions: how likely is an interaction, and how bad is the delay? The most important action is hydrated without `@defer`. Areas directly below use `viewport` or `idle`, so that they are ready before the click. Rarely used ones use `interaction`. Purely displaying content uses `never`. With areas whose state depends on others, `when` fits. I then check with field data whether INP has deteriorated due to late loading, since moving work can also shift the delay to the first interaction.' },
    { level: 'scenario', question: 'The team has provided each of 40 cards on a page with hydrate on interaction. The measurement shows hardly any improvement. Why?', answer: 'All cards use the same component, so its code is loaded only once. 40 blocks save no bytes, but only the work of connecting, and increase the administration. Where does the time really go? With the analysis and the performance recording, find the largest parts, often the framework, third-party scripts or a library in the layout. One block around the whole list would be simpler. Perhaps the server time or the images are the bottleneck. Optimise in the order of the measured shares.' },
    { level: 'production', question: 'After introducing incremental hydration, the conversion rate on mobile phones falls slightly although the loading time is better. What do you examine?', answer: 'Presumably the first interaction now takes longer: with `interaction`, the code is loaded only with the tap, which can take a second in slow networks. Look at INP and the duration between the first tap and the reaction, separated by area and network. Hydrate parts that are part of the purchase immediately or with `idle`, and preload their code with `prefetch on idle`. Give immediate feedback on tapping. Check for errors such as outdated numbers in static areas and forms whose entries are lost. Compare the variants in an A/B test and not only before and after, since other influences are possible.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Product page', task: 'Divide a page with six areas and assign a trigger with a reason to each.', expected: 'The initial JavaScript decreases measurably.' },
    { level: 'intermediate', title: 'Two kinds of visits', task: 'Show the difference between direct entry and navigation for one block.', expected: 'You document which trigger was effective in each case.' },
    { level: 'advanced', title: 'Nesting', task: 'Build three nested blocks and follow the order of loading in the network tab after a click inside.', expected: 'The order runs from the outside to the inside.' },
  ],
  quiz: [
    { question: 'What does the user see before a block with hydrate on interaction is hydrated?', options: ['The placeholder', 'Nothing', 'The finished content from the server', 'A loading indicator'], answer: 2, explanation: 'Only the code is missing.' },
    { question: 'What happens to the first click in such a block?', options: ['It is lost', 'It is executed after hydration', 'It reloads the page', 'It causes an error'], answer: 1, explanation: 'Events are recorded and replayed.' },
    { question: 'How is incremental hydration switched on in Angular 22?', options: ['With withIncrementalHydration()', 'With a flag in angular.json', 'It is active by default with provideClientHydration()', 'It does not exist'], answer: 2, explanation: 'The function is deprecated since 22.' },
  ],
  diagrams: [],
};
