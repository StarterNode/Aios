/**
 * AIOS Component - Modal
 * Reusable modal/dialog component
 */

const ModalComponent = {
  /**
   * Show a confirmation modal
   */
  confirm(options = {}) {
    const {
      title = 'Confirm',
      message = 'Are you sure?',
      confirmText = 'Confirm',
      cancelText = 'Cancel',
      danger = false,
      onConfirm = () => {},
      onCancel = () => {}
    } = options;

    // Create modal element
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal">
        <div class="modal-header">
          <h2>${title}</h2>
          <p>${message}</p>
        </div>
        <div class="modal-footer">
          <button class="modal-btn modal-btn--secondary" id="modalCancel">${cancelText}</button>
          <button class="modal-btn ${danger ? 'modal-btn--danger' : 'modal-btn--primary'}" id="modalConfirm">${confirmText}</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    // Event handlers
    const close = () => {
      modal.remove();
    };

    modal.querySelector('#modalCancel').addEventListener('click', () => {
      onCancel();
      close();
    });

    modal.querySelector('#modalConfirm').addEventListener('click', () => {
      onConfirm();
      close();
    });

    // Close on backdrop click
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        onCancel();
        close();
      }
    });

    // Close on Escape
    const escHandler = (e) => {
      if (e.key === 'Escape') {
        onCancel();
        close();
        document.removeEventListener('keydown', escHandler);
      }
    };
    document.addEventListener('keydown', escHandler);

    return { close };
  },

  /**
   * Show an alert modal
   */
  alert(options = {}) {
    const {
      title = 'Alert',
      message = '',
      buttonText = 'OK',
      onClose = () => {}
    } = options;

    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal">
        <div class="modal-header">
          <h2>${title}</h2>
          <p>${message}</p>
        </div>
        <div class="modal-footer">
          <button class="modal-btn modal-btn--primary" id="modalOk">${buttonText}</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    const close = () => {
      modal.remove();
      onClose();
    };

    modal.querySelector('#modalOk').addEventListener('click', close);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) close();
    });

    return { close };
  }
};

window.ModalComponent = ModalComponent;
