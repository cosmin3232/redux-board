import { bootstrapApplication } from '@angular/platform-browser'
import { Component, effect, inject } from '@angular/core'
import { provideRouter, RouterOutlet, withComponentInputBinding } from '@angular/router'
import { provideHttpClient } from '@angular/common/http'
import { provideStore } from '@ngxs/store'
import { BoardState } from './app/board.state'
import { routes } from './app/routes'
import { Settings } from './app/preferences'

@Component({ selector: 'app-root', imports: [RouterOutlet], template: '<router-outlet />' })
class App {
  private readonly settings = inject(Settings)
  constructor() {
    effect(() => { document.documentElement.style.colorScheme = this.settings.values().theme })
  }
}

bootstrapApplication(App, {
  providers: [provideHttpClient(), provideStore([BoardState]), provideRouter(routes, withComponentInputBinding())],
}).catch(console.error)
