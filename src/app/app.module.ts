import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { RouteReuseStrategy, RouterModule } from '@angular/router';
import { IonicModule, IonicRouteStrategy } from '@ionic/angular/lazy';
import { AppComponent } from './app.component';
import { SettingsPage } from './pages/settings.page';
import { TalkPage } from './pages/talk.page';

@NgModule({
  declarations: [AppComponent, TalkPage, SettingsPage],
  imports: [
    BrowserModule,
    IonicModule.forRoot(),
    RouterModule.forRoot([
      { path: 'talk', component: TalkPage },
      { path: 'settings', component: SettingsPage },
      { path: '**', redirectTo: 'talk' },
    ]),
  ],
  providers: [{ provide: RouteReuseStrategy, useClass: IonicRouteStrategy }],
  bootstrap: [AppComponent],
})
export class AppModule {}
