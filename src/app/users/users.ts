import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserService, User, Action } from '../core/user';
import { ActionService } from '../core/action';

@Component({
  selector: 'app-users',
  imports: [CommonModule, FormsModule],
  templateUrl: './users.html',
  styleUrl: './users.scss'
})
export class Users implements OnInit {

  users: User[] = [];
  allActions: Action[] = [];

  showForm = false;
  newUser = { name: '', username: '', password: '' };

  userToDelete: User | null = null;
  deleteReason = '';
  formError = '';
  actionError = '';

  userForPermissions: User | null = null;
  userPermissionIds: Set<number> = new Set();

  constructor(
    private userService: UserService,
    private actionService: ActionService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    this.loadUsers();
    this.actionService.getAll().subscribe({
      next: (data) => this.allActions = data
    });
  }

  loadUsers() {
    this.userService.getAll().subscribe({
      next: (data) => {
        this.users = data;
        this.cdr.detectChanges();
      }
    });
  }

  openForm() {
    this.showForm = true;
    this.newUser = { name: '', username: '', password: '' };
  }

  closeForm() {
    this.showForm = false;
  }

  saveUser() {
    this.formError = '';
    this.userService.create(this.newUser.name, this.newUser.username, this.newUser.password).subscribe({
      next: () => {
        this.closeForm();
        this.loadUsers();
      },
      error: (err) => {
        console.error('Error al crear usuario:', err);
        this.formError = err.error?.message || 'No se pudo crear el usuario.';
      }
    });
  }

  toggleActive(user: User) {
    this.actionError = '';
    this.userService.toggleActive(user.id, !user.active).subscribe({
      next: () => this.loadUsers(),
      error: (err) => {
        console.error('Error al cambiar el estado del usuario:', err);
        this.actionError = err.error?.message || 'No se pudo cambiar el estado del usuario.';
      }
    });
  }

  openDeleteModal(user: User) {
    this.userToDelete = user;
    this.deleteReason = '';
    this.formError = '';
  }

  closeDeleteModal() {
    this.userToDelete = null;
  }

  confirmDelete() {
    if (!this.userToDelete) return;
    this.userService.delete(this.userToDelete.id, this.deleteReason).subscribe({
      next: () => {
        this.closeDeleteModal();
        this.loadUsers();
      },
      error: (err) => {
        console.error('Error al eliminar usuario:', err);
        this.formError = err.error?.message || 'No se pudo eliminar el usuario.';
      }
    });
  }

  openPermissionsModal(user: User) {
    this.userForPermissions = user;
    this.userService.getPermissions(user.id).subscribe({
      next: (permissions) => {
        this.userPermissionIds = new Set(permissions.map(p => p.id));
        this.cdr.detectChanges();
      }
    });
  }

  closePermissionsModal() {
    this.userForPermissions = null;
  }

  isChecked(actionId: number): boolean {
    return this.userPermissionIds.has(actionId);
  }

  togglePermission(actionId: number) {
    if (this.userPermissionIds.has(actionId)) {
      this.userPermissionIds.delete(actionId);
    } else {
      this.userPermissionIds.add(actionId);
    }
  }

  savePermissions() {
    if (!this.userForPermissions) return;
    const ids = Array.from(this.userPermissionIds);
    this.userService.setPermissions(this.userForPermissions.id, ids).subscribe({
      next: () => this.closePermissionsModal()
    });
  }

  getActionsByModule(module: string): Action[] {
    return this.allActions.filter(a => a.module === module);
  }

  getModules(): string[] {
    return [...new Set(this.allActions.map(a => a.module))];
  }

}
