import { Injectable, inject } from '@angular/core'
import { Store } from '@ngxs/store'
import { MatSnackBar } from '@angular/material/snack-bar'
import { firstValueFrom } from 'rxjs'
import { BoardState, DeleteRecord } from './board.state'

@Injectable({ providedIn: 'root' })
export class BoardUI {
  private readonly store = inject(Store)
  private readonly snack = inject(MatSnackBar)
  readonly data = this.store.selectSignal(BoardState.data)

  async run(action: object, success: string) {
    try {
      await firstValueFrom(this.store.dispatch(action))
      this.snack.open(success, 'Dismiss', { duration: 2500 })
      return true
    } catch (error) {
      this.snack.open(error instanceof Error ? error.message : 'Could not save your changes.', 'Dismiss')
      return false
    }
  }

  async remove(kind: DeleteRecord['kind'], id: string, name: string) {
    if (!window.confirm('Delete ' + name + '? This action cannot be undone.')) return false
    return this.run(new DeleteRecord(kind, id), 'Deleted ' + name)
  }
}
