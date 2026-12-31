import { COVERAGE_COPY, type CoverageCopy } from './copy';

/**
 * The Spanish screens: same keys and `{name}` values as `COVERAGE_COPY`.
 * Neutral Latin American Spanish, "usted", with the terms Oregon uses on its
 * own Spanish pages. Values that are not wording (the path, program ids, the
 * dollar sign, the file name of the English letter) point at the English object.
 *
 * `letterGrounds` are the person's own words, so they stay in the first person.
 * The papers themselves are printed in English.
 */

const CHILD_PROOF =
  'El acta de nacimiento de mi niño, o un registro escolar o médico que muestre su edad y su dirección.';
const TREATMENT_PROOF = 'Una carta de mi programa de tratamiento que diga que yo participo.';
const TANF_LABEL =
  'Recibo ayuda en efectivo de TANF, y estoy cumpliendo con sus reglas de trabajo (mi plan de JOBS).';
const TANF_PROOF = 'Mi plan de JOBS, y un registro que muestre que participé.';
const DISABILITY_PAY_PROOF =
  'Mi carta de concesión de beneficios del Seguro Social, del VA o de mi compañía de seguros.';
const CARE_PROOF =
  'Una nota del médico o del coordinador de cuidados de esa persona que diga que yo la cuido.';
const PREGNANCY_END_PROOF = 'Un registro del nacimiento, o de la fecha en que terminó el embarazo.';
const FOSTER_PROOF =
  'Una carta o un registro que muestre que yo estaba en cuidado de crianza (foster care) a los 18 años.';
const NOT_LEGAL_ADVICE = 'Esto no es asesoría legal. ODHS y OHA deciden.';
const NOT_SETTLED = 'Aún no está definido';
const CHECK_EVERY_PROGRAM = 'Revisar todos los programas';
const NEXT_STEPS_TITLE = 'Qué hacer después';
const UNCHECKED_TAG = 'Aún sin revisar';

const letterGrounds: CoverageCopy['letterGrounds'] = {
  ohp_child: {
    label: 'Soy el padre, la madre o la persona que cuida a un niño de {maxAge} años o menos.',
    proof: CHILD_PROOF,
  },
  ohp_tribal: {
    label: 'Soy indígena estadounidense o nativo de Alaska.',
    proof:
      'Mi identificación tribal o mi carta de inscripción en la tribu, o una carta de mi clínica de salud para indígenas.',
  },
  ohp_veteran: {
    label: 'Soy veterano. El VA califica mi discapacidad como total.',
    proof: 'Mi carta de beneficios del VA que muestre una calificación total (100%).',
  },
  ohp_treatment: {
    label: 'Estoy en un programa de tratamiento por consumo de drogas o alcohol.',
    proof: TREATMENT_PROOF,
  },
  ohp_disability_benefits: {
    label: 'Recibo SSI o SSDI. Pido que anoten en mi caso que tengo esta exención.',
    proof: 'Mi carta de concesión de beneficios del Seguro Social.',
    mayApply: {
      label: 'Recibo pagos por discapacidad. Pido que me marquen como médicamente frágil.',
      proof: 'Mi carta de concesión de beneficios del VA o de mi compañía de seguros.',
    },
  },
  ohp_tanf: {
    label: TANF_LABEL,
    proof: TANF_PROOF,
  },
  ohp_postpartum: {
    label: 'Estuve embarazada en los últimos 12 meses.',
    proof: PREGNANCY_END_PROOF,
    mayApply: {
      label: 'Estuve embarazada en los últimos 12 meses. Por favor, revisen si yo tenía OHP en ese momento.',
      proof: PREGNANCY_END_PROOF,
    },
  },
  ohp_foster: {
    label:
      'Estaba en cuidado de crianza (foster care) cuando cumplí 18 años. Tenía OHP o Medicaid en ese momento. Tengo menos de {underAge} años.',
    proof: FOSTER_PROOF,
    mayApply: {
      label:
        'Estaba en cuidado de crianza (foster care) cuando cumplí 18 años. Tenía OHP o Medicaid en ese momento. Pregunto si esta exención todavía se aplica a mí a los {pageAge} años.',
      proof: FOSTER_PROOF,
    },
  },
  ohp_snap_work_rule: {
    label: 'Recibo SNAP, y la regla de trabajo de SNAP se aplica a mí.',
    proof: 'Mi aviso más reciente de SNAP, y los comprobantes de horas que guardo para SNAP.',
    mayApply: {
      label:
        'Recibo SNAP. Si la regla de trabajo de SNAP se aplica a mí, pido una exención de la regla de trabajo de OHP.',
      proof: 'Mi aviso más reciente de SNAP.',
    },
  },
  ohp_health_condition: {
    label:
      'Tengo un problema de salud que me hace difícil trabajar o hacer las tareas diarias. Pido que me marquen como médicamente frágil.',
    proof: 'Una nota de mi médico, enfermero o consejero que diga cuál es mi problema de salud y cómo me limita.',
  },
  ohp_care_disabled: {
    label: 'Cuido a una persona con una discapacidad.',
    proof: CARE_PROOF,
  },
  snap_child: {
    label: 'Tengo a mi cargo a un niño menor de {underAge} años que vive conmigo.',
    proof: CHILD_PROOF,
  },
  snap_unemployment: {
    label: 'Recibo beneficios de desempleo.',
    proof: 'Mi carta de concesión de beneficios de desempleo o mi registro de pagos.',
  },
  snap_tribal: {
    label: 'Soy miembro inscrito de una tribu reconocida por el gobierno federal, o soy nativo de Alaska.',
    proof:
      'Mi identificación tribal o mi carta de inscripción en la tribu, o un registro que muestre que soy nativo de Alaska.',
  },
  snap_disability_benefits: {
    label: 'Recibo pagos por discapacidad.',
    proof: DISABILITY_PAY_PROOF,
    mayApply: {
      label: 'Soy veterano con una calificación de discapacidad del VA. Pregunto si eso me da una exención.',
      proof: 'Mi carta de beneficios del VA que muestre mi calificación y mis pagos.',
    },
  },
  snap_student: {
    label: 'Estoy en la escuela o en capacitación al menos medio tiempo.',
    proof: 'Una carta o un horario de clases de mi escuela que muestre que estudio al menos medio tiempo.',
  },
  snap_treatment: {
    label: 'Voy a un programa de tratamiento por consumo de drogas o alcohol.',
    proof: TREATMENT_PROOF,
  },
  snap_tanf: {
    label: TANF_LABEL,
    proof: TANF_PROOF,
  },
  snap_tribal_ihs: {
    label: 'Puedo recibir atención de los servicios de salud para indígenas.',
    proof: 'Una carta de mi clínica de salud para indígenas.',
  },
  snap_health_condition: {
    label: 'Tengo un problema de salud que me hace difícil trabajar.',
    proof: 'Una nota de mi médico, enfermero o consejero que diga que no puedo trabajar.',
  },
  snap_care_disabled: {
    label: 'Cuido a una persona que tiene una discapacidad o está muy enferma.',
    proof: CARE_PROOF,
  },
};

export const COVERAGE_COPY_ES: CoverageCopy = {
  path: COVERAGE_COPY.path,
  standingLine: NOT_LEGAL_ADVICE,
  programShort: COVERAGE_COPY.programShort,

  meta: {
    title: 'Conserve su OHP y SNAP: una revisión de dos minutos',
    description:
      'Hay nuevas reglas de trabajo para algunos adultos con el Plan de Salud de Oregon (OHP) y SNAP. Conteste unas preguntas para ver cuál parece ser su situación. Sin clave, sin cuenta, y no se guarda nada.',
  },

  entry: {
    landingTag: 'Nuevas reglas de trabajo',
    landing: '¿Tiene OHP o SNAP? Vea si las nuevas reglas de trabajo se aplican a usted.',
    needsKey: '¿Tiene OHP o SNAP? Puede revisar las nuevas reglas de trabajo sin una clave.',
    link: 'Haga la revisión de dos minutos',
    footer: 'Conserve su OHP o SNAP: revise las nuevas reglas de trabajo',
  },

  programIds: COVERAGE_COPY.programIds,

  footerNote:
    'Solo son cálculos aproximados. Esto no es asesoría legal. ODHS y OHA deciden. La revisión de cobertura funciona en su navegador. Sus respuestas no se guardan y no se envían a ningún lado.',

  backHome: 'Volver al buscador de beneficios',

  language: {
    choose: 'Elegir idioma',
    notice:
      'Esta traducción fue hecha por inteligencia artificial (IA). Todavía no la ha revisado una persona que hable español como lengua materna. Si algo no está claro, lea la versión en inglés. La versión en inglés es en la que debe confiar.',
  },

  footer: {
    title: 'Navegar',
    home: 'Inicio',
    intake: CHECK_EVERY_PROGRAM,
    about: 'Acerca de',
  },

  intro: {
    eyebrow: 'Conserve su cobertura',
    title: '¿Las nuevas reglas de trabajo se aplican a usted?',
    lead: 'Las nuevas reglas federales de trabajo se aplican a algunos adultos con OHP o SNAP. OHP es el Plan de Salud de Oregon. Las reglas piden 80 horas al mes de trabajo, escuela, servicio o un programa de trabajo. Otros adultos tienen una exención. Conteste unas preguntas cortas para ver cuál parece ser su situación.',
    pills: ['Unos 2 minutos', 'Sin cuenta ni clave', 'No se guarda nada'],
    points: [
      {
        title: 'Es rápida.',
        body: 'Usted ve una pregunta a la vez. La mayoría de las personas termina en unos dos minutos.',
      },
      {
        title: 'Se queda con usted.',
        body: 'Sus respuestas se quedan en esta página, en su dispositivo. No las guardamos ni las enviamos a ningún lado. Si actualiza o cierra la página, se borran.',
      },
      {
        title: 'Es un primer vistazo.',
        body: NOT_LEGAL_ADVICE,
      },
    ],
    start: 'Empezar la revisión',
    who: 'Para adultos en Oregon que reciben OHP, SNAP o los dos.',
  },

  question: {
    progress: 'Pregunta {n}',
    progressLimit: 'Máximo {max}. Muchas personas terminan antes.',
    progressLabel: 'Preguntas contestadas',
    back: 'Atrás',
    next: 'Siguiente',
    countyPlaceholder: 'Elija un condado',
    suffix: {
      age: 'años',
      youngestChildAge: 'años',
      workHours: 'horas al mes',
      workProgramHours: 'horas al mes',
      volunteerHours: 'horas al mes',
      monthlyEarnings: 'al mes',
      householdMonthlyIncome: 'al mes',
      earningsLast6Months: 'en 6 meses',
    },
    dollarSign: COVERAGE_COPY.question.dollarSign,
    stays: 'Sus respuestas se quedan solo en esta página. Si actualiza o cierra la página, se borran.',
    errors: {
      pickOne: 'Elija una respuesta para seguir.',
      pickSome: 'Marque todas las que correspondan, o marque \u201CNinguna de estas\u201D.',
      number: 'Escriba un número, usando solo dígitos.',
      separators: 'Escriba un número como 37.5 o 1,200. También puede dejar fuera los decimales.',
      whole: 'Escriba un número entero, sin punto decimal.',
      range: 'Escriba un número del {min} al {max}.',
      atLeast: 'Escriba {min} o más.',
    },
  },

  result: {
    eyebrow: 'Su resultado',
    title: 'Esta parece ser su situación.',
    kind: {
      not_applicable: 'Parece que la regla no se aplica',
      exempt: 'Parece tener una exención',
      meeting: 'Parece cumplir con la regla',
      short: 'Parece que le falta',
      cannot_tell: 'Aún no se puede saber',
    },
    kindVariants: {
      exempt_while_snap: 'Parece tener una exención solo mientras reciba SNAP',
      not_applicable_through: 'Parece que no se aplica hasta el {date}',
    },
    reasonMarks: {
      met: 'Parece cumplido',
      unmet: 'Parece no cumplido',
      unknown: 'Aún no se sabe',
      spare: 'Otra manera. Usted no la necesita.',
      turning_point: 'Si eso cambia',
    },
    startHere: 'Empiece aquí. Su resultado de OHP depende de SNAP.',
    askWho: 'Pregunte a {agency}.',
    hoursSure: 'Horas que cuentan con seguridad',
    certainty: {
      direct: 'Parece que se aplica',
      may_apply: 'Esto lo decide la agencia',
      short_term: 'Dura poco tiempo',
    },
    hours: '{counted} de {required} horas al mes',
    hoursShort: 'Horas que faltan: {short}',
    ohpDates: {
      both: 'La regla empieza el {start}, pero Oregon dice que nadie perderá OHP por ella hasta el {through}.',
      startOnly: 'La regla empieza el {start}.',
      ended:
        'Oregon dijo que nadie perdería OHP por esta regla, pero solo hasta el {through}. Esa fecha ya pasó. Pregunte a ODHS qué pasa ahora.',
      sourceUpdated: 'Fuente: oregon.gov, actualizada el {date}',
      sourceRead: 'Fuente: oregon.gov, leída el {date}',
    },
    call: {
      ohp: 'Llame a Atención al Cliente de ONE:',
      snap: 'Llame a la línea de reglas de trabajo de SNAP:',
    },
    both: 'Para los dos programas',
    detailsTitle: 'Más sobre {program}',
    sections: {
      next: 'Haga esto ahora',
      why: 'Por qué',
      possible: 'Qué más podría aplicarse',
      options: 'Maneras de cumplir con la regla',
      deciders: 'Qué lo aclararía',
      tell: 'Qué más decirle a {agency}',
      keep: 'Comprobantes para guardar',
      timing: 'Fechas y plazos',
      caveats: NOT_SETTLED,
    },
    proofLabel: 'Comprobante:',
    askLabel: 'Pregunte:',
    notFinal: NOT_SETTLED,
    draft: {
      title: 'Las citas de la ley que aparecen aquí son un borrador de trabajo.',
      body: `Todavía no hemos comparado parte de este texto con el texto oficial. Cada cita marcada \u201C${UNCHECKED_TAG}\u201D tiene un enlace al texto oficial.`,
    },
    change: 'Cambiar mis respuestas',
    startOver: 'Empezar de nuevo',
    notSaved:
      'Aquí no se guarda nada. Si actualiza o cierra esta página, sus respuestas y su resultado se borran. Descargue primero sus papeles.',
    more: '¿Quiere ver qué otra ayuda podría recibir?',
    moreLink: CHECK_EVERY_PROGRAM,
  },

  rule: {
    summary: 'La regla en las palabras de la ley',
    checked: 'Comparada con el texto oficial el {date}.',
    unverifiedTag: UNCHECKED_TAG,
    unverified: 'Todavía no hemos comparado este texto con el texto oficial.',
    notFinal: `${NOT_SETTLED}.`,
    source: 'Leer el texto oficial',
    quotesInEnglish: 'Las citas de la ley y de las páginas de las agencias se muestran en inglés, su idioma original.',
    newTab: '(se abre en una pestaña nueva)',
  },

  papers: {
    eyebrow: 'Para llevar',
    title: 'Papeles para llevar con usted',
    lead: 'Cada papel se crea como un PDF en su dispositivo. No se envía nada a nosotros ni a la agencia.',
    inEnglish: 'Los papeles están en inglés, porque los lee el personal de ODHS y OHA.',
    details: {
      legend: 'Sus datos (opcional)',
      note: 'Lo que escriba aquí solo se imprime en sus papeles. Nunca sale de este dispositivo, y se borra cuando actualiza o cierra la página. Deje un espacio vacío para tener una línea en blanco que puede llenar a mano.',
      name: 'Su nombre',
      caseNumber: 'Número de caso o identificación de Oregon',
      more: 'Agregue su fecha de nacimiento, teléfono o dirección',
      dateOfBirth: 'Fecha de nacimiento',
      phone: 'Número de teléfono',
      address: 'Dirección postal',
      addressHint: 'Use una línea para la calle y otra línea para la ciudad, el estado y el código postal (ZIP).',
    },
    letter: {
      title: 'Carta de exención',
      body: 'Una carta que le dice a la agencia por qué usted cree que la regla de trabajo no se aplica a usted. Le pide a la agencia que decida.',
      reasons: 'Motivos para poner en la carta de {program}',
      chooseReasons:
        'Marque cada motivo que quiera presentar. Deje uno sin marcar si no sabe con seguridad que es cierto para usted.',
      noReasons: 'Marque al menos un motivo para crear la carta.',
      proofHelps: 'Comprobante que ayuda:',
      sendProof: 'Voy a enviar comprobantes con la carta',
      sendProofHint:
        'Entonces la carta pone el comprobante de cada motivo. Déjelo sin marcar si todavía no va a enviar comprobantes.',
      citations: 'Agregar las citas de la ley a la carta',
      citationsChecked: 'Las comparamos con el texto oficial el {date}.',
      citationsUnverified:
        'Todavía no hemos comparado estas citas con el texto oficial. No aparecen en la carta a menos que usted las agregue.',
      citationLabel: 'Ley o regla:',
      addressedTo: 'La carta de {program} va dirigida a {org}.',
      addressedToAll: 'Cada carta va dirigida a {org}.',
      addresseeUnverified: 'No hemos confirmado este nombre. Revíselo en una carta de la agencia.',
      howToSend: `Las maneras de enviarla están en \u201C${NEXT_STEPS_TITLE}\u201D.`,
      twoLetters: 'Usted recibe una carta por cada programa que tenga un motivo marcado, en un solo archivo.',
      button: 'Crear mi carta de exención',
      fileName: COVERAGE_COPY.papers.letter.fileName,
    },
    log: {
      title: 'Registro de horas',
      body: 'Una página para anotar sus horas de un mes. Guárdela con sus talones de pago.',
      month: 'Mes',
      mode: 'Qué llenar',
      blank: 'Un formulario en blanco',
      blankHint: 'Usted llena todo a mano.',
      prefilled: 'Llenar con lo que les dije',
      prefilledHint: 'Agrega sus programas. Si sabemos de una paga que también cumple con la regla, también la agrega.',
      prefilledPay:
        'También agrega su paga normal de {pay} al mes. Revise que sea correcta para este mes antes de firmar.',
      rowsStayEmpty: 'Las líneas de los días quedan vacías. No sabemos qué días trabajó usted.',
      button: 'Crear mi registro de horas',
    },
    steps: {
      title: NEXT_STEPS_TITLE,
      body: 'Una página con sus pasos, a quién llamar y cómo reportar. Es para usted, no para la agencia.',
      button: 'Crear mi página de próximos pasos',
      keep: 'Guarde: {item}',
      openQuestion: 'Pregunta abierta: {item}',
      forPrograms: 'Para {programs}',
      waysTitle: 'Cómo reportar sus horas o una exención',
      waysSource: 'Estas son las maneras que Oregon tiene en oregon.gov. Las leímos el {date}.',
      ways: {
        phoneHours: {
          ohp: 'de lunes a viernes, de 7 a.m. a 6 p.m., hora del Pacífico',
          snap: 'de lunes a viernes, de 8 a.m. a 5 p.m., hora del Pacífico',
        },
        phone: {
          ohp: {
            label: 'Teléfono para OHP ({line})',
            note: 'Llame para reportar sus horas o una exención, o para hacer una pregunta. Horario: {hours}.',
          },
          snap: {
            label: 'Teléfono para las reglas de trabajo de SNAP ({line})',
            note: 'Llame para reportar una exención, entregar comprobantes o hacer una pregunta. Horario: {hours}. Puede pedir un intérprete.',
          },
        },
        phoneChanges: {
          label: 'Teléfono para otros cambios de SNAP ({line})',
          note: 'Llame para reportar un cambio, como menos horas de trabajo. Horario: {hours}.',
        },
        online: {
          label: 'En línea ({name})',
          note: 'Entre a su cuenta ONE. Ahí puede reportar sus horas, sus actividades o una exención. La aplicación {app} también sirve.',
        },
        inPerson: {
          label: 'En persona',
          note: 'Vaya a una oficina local de ODHS. Este sitio web las muestra.',
        },
        email: {
          label: 'Correo electrónico para las reglas de trabajo de SNAP',
          note: 'Ponga su nombre completo y su número de teléfono. Diga cuál es la mejor hora para comunicarse con usted. Agregue su número de caso de SNAP si lo tiene. Diga qué exención le corresponde, o cómo cumple con la regla. Agregue comprobantes, como un talón de pago o una carta firmada.',
        },
        mail: {
          label: 'Correo postal para OHP',
          labelSnap: 'Correo postal para SNAP',
          valueSnap: 'Use la dirección postal que aparece en sus avisos de SNAP',
        },
        help: {
          label: 'Ayuda con OHP',
          note: 'Busque un asistente certificado de OHP cerca de usted.',
        },
      },
      dates: {
        ohpStart: 'La regla de trabajo de OHP empieza el',
        ohpNoClosure: 'Oregon dice que nadie pierde OHP por la regla hasta el',
      },
    },
    contactUnverified: 'No hemos confirmado este número de teléfono. Revíselo en una carta de la agencia.',
    working: 'Creando su PDF\u2026',
    done: 'Su PDF está listo. Búsquelo en sus descargas.',
    failed: 'No pudimos crear el PDF. Revise su conexión y vuelva a intentarlo.',
    notices: {
      'left-blank':
        'Algo que usted escribió tiene letras o símbolos que el PDF no puede mostrar. Esa línea queda en blanco. Por favor, escríbala a mano.',
      'rows-left-out':
        'Algunas filas quedaron fuera del registro. Cada fila necesita una fecha dentro del mes del registro y horas entre 0 y 24.',
    },
  },

  letterGrounds,
};
