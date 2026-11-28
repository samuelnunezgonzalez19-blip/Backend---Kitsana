import { NextFunction, Request, Response } from 'express';
import * as usuariosService from './usuarios.service';

export async function getPerfil(req: Request, res: Response, next: NextFunction) {
  try {
    const perfil = await usuariosService.obtenerPerfil(req.user!.id);
    res.json({ ok: true, perfil });
  } catch (error) {
    next(error);
  }
}

export async function updatePerfil(req: Request, res: Response, next: NextFunction) {
  try {
    const salud = req.body.perfilSalud ?? req.body;
    const perfil = await usuariosService.actualizarPerfil(req.user!.id, {
      nombre: req.body.nombre,
      conocimientoMedico: req.body.conocimientoMedico ?? req.body.conocimiento_medico,
      edad: salud.edad,
      alergias: salud.alergias,
      condicionMedica: salud.condicionMedica ?? salud.condicion_medica,
      grupoSanguineo: salud.grupoSanguineo ?? salud.grupo_sanguineo,
    });
    res.json({ ok: true, perfil });
  } catch (error) {
    next(error);
  }
}

export async function getContactos(req: Request, res: Response, next: NextFunction) {
  try {
    const contactos = await usuariosService.listarContactos(req.user!.id);
    res.json({ ok: true, total: contactos.length, contactos });
  } catch (error) {
    next(error);
  }
}

export async function postContacto(req: Request, res: Response, next: NextFunction) {
  try {
    const contacto = await usuariosService.crearContacto(req.user!.id, {
      nombre: req.body.nombre,
      telefono: req.body.telefono,
      relacion: req.body.relacion,
    });
    res.status(201).json({ ok: true, contacto });
  } catch (error) {
    next(error);
  }
}

export async function putContacto(req: Request, res: Response, next: NextFunction) {
  try {
    const contacto = await usuariosService.actualizarContacto(
      req.user!.id,
      String(req.params.id),
      {
        nombre: req.body.nombre,
        telefono: req.body.telefono,
        relacion: req.body.relacion,
      }
    );
    res.json({ ok: true, contacto });
  } catch (error) {
    next(error);
  }
}

export async function deleteContacto(req: Request, res: Response, next: NextFunction) {
  try {
    await usuariosService.eliminarContacto(req.user!.id, String(req.params.id));
    res.json({ ok: true, message: 'Contacto eliminado correctamente' });
  } catch (error) {
    next(error);
  }
}

export async function getUsuariosAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const usuarios = await usuariosService.listarUsuariosAdmin(Number(req.query.limit));
    res.json({ ok: true, total: usuarios.length, usuarios });
  } catch (error) {
    next(error);
  }
}

export async function patchEstadoUsuario(req: Request, res: Response, next: NextFunction) {
  try {
    const usuario = await usuariosService.cambiarEstadoUsuario(
      String(req.params.id),
      req.body.activo,
      req.user!.id
    );
    res.json({ ok: true, usuario });
  } catch (error) {
    next(error);
  }
}
