package pe.edu.utp.techzone.exception;

/**
 * Conflicto con el estado actual de los datos (HTTP 409).
 * Se usa, por ejemplo, cuando ya existe una caja abierta para el mismo usuario
 * o cuando se intenta devolver mas unidades de las disponibles.
 */
public class ConflictException extends RuntimeException {
    public ConflictException(String mensaje) {
        super(mensaje);
    }
}
