import type { CoverageStrings } from './strings';

/**
 * The Spanish bundle: same keys and `{name}` values as `COVERAGE_STRINGS_EN`.
 * Neutral Latin American Spanish, "usted", with the terms Oregon uses on its
 * own Spanish pages (regla de trabajo, exención, comprobante, aviso).
 *
 * Every hedge in the English is kept at the same strength: "appears" is
 * "parece", "may" is "puede que" or "podría", and the agency decides.
 * Sentences that carry a count are written so they read right for any
 * number, 0 and 1 included ("Horas que faltan: {short}").
 */

const yesNo = { yes: 'Sí', no: 'No' };

const ANY_THAT_FIT = 'Marque todas las que correspondan.';
const CLOSE_GUESS = 'Un cálculo aproximado está bien.';
const SELF_EMPLOYED_COSTS = 'Si trabaja por cuenta propia, reste los costos de su trabajo.';

const CHILD_PROOF =
  'El acta de nacimiento de su niño, o un registro escolar o médico que muestre su edad y su dirección.';
const TREATMENT_PROOF = 'Una carta de su programa de tratamiento que diga que usted participa.';
const TANF_TEXT =
  'Usted recibe TANF y está cumpliendo con sus reglas de trabajo. Parece que esto le da una exención.';
const TANF_PROOF = 'Su plan de JOBS, y cualquier registro que muestre que usted participó.';
const CARE_PROOF =
  'Una nota del médico o del coordinador de cuidados de esa persona que diga que usted la cuida.';
const SNAP_HOURS_PROOF = 'Su aviso más reciente de SNAP, y los comprobantes de horas que guarda para SNAP.';
const FOSTER_PROOF =
  'Cualquier carta o registro que muestre que usted estaba en cuidado de crianza (foster care) a los 18 años.';
const SCHOOL_LETTER =
  'Una carta o un horario de clases de su escuela que muestre que usted estudia al menos medio tiempo.';
const NO_DOCTOR_NOTE_2027 = 'En 2027 Oregon no pide una nota de un médico.';

const questions: CoverageStrings['questions'] = {
  benefits: {
    text: '¿Cuáles de estos recibe ahora?',
    help: 'OHP es el Plan de Salud de Oregon. Es cobertura de salud gratis. También se le llama Medicaid. SNAP es dinero para comida en una tarjeta Oregon Trail.',
    options: {
      ohp: 'Plan de Salud de Oregon (OHP)',
      snap: 'Beneficios de alimentos de SNAP',
      both: 'Los dos',
    },
  },
  age: {
    text: '¿Cuántos años tiene?',
    help: 'Las reglas dependen de su edad.',
  },
  county: {
    text: '¿En qué condado vive?',
    help: 'La regla de SNAP está en vigor en la mayor parte de Oregon. ODHS dice que siete condados y algunas tierras tribales están exentos hasta el fin de 2026.',
    options: { not_sure: 'No sé' },
  },
  pregnancy: {
    text: '¿Está embarazada, o estuvo embarazada en los últimos 12 meses?',
    options: {
      pregnant: 'Estoy embarazada ahora',
      recent: 'Estuve embarazada en los últimos 12 meses',
      no: 'No',
    },
  },
  medicare: {
    text: '¿Tiene Medicare?',
    help: 'Medicare es el plan de salud federal para personas de 65 años o más. Algunas personas con una discapacidad también lo tienen. La tarjeta es roja, blanca y azul.',
    options: { yes: 'Sí', no: 'No', not_sure: 'No sé' },
  },
  tribal: {
    text: '¿Es usted indígena estadounidense o nativo de Alaska?',
    options: {
      member: 'Sí, soy miembro inscrito de una tribu reconocida por el gobierno federal, o soy nativo de Alaska',
      ihs_eligible:
        'No estoy inscrito. Pero puedo recibir atención como indígena en el Servicio de Salud Indígena (Indian Health Service), en una clínica tribal o en una clínica urbana para indígenas',
      no: 'No',
    },
  },
  caresForChild: {
    text: '¿Vive con usted un niño que está a su cargo?',
    help: 'Diga que sí si usted es el padre, la madre o el tutor legal del niño, o el pariente que lo cuida. Si cuida a un niño que no vive con usted, diga que no aquí y avise a ODHS. Para OHP, eso todavía podría darle una exención.',
    options: yesNo,
  },
  youngestChildAge: {
    text: '¿Cuántos años tiene el niño más pequeño?',
    help: 'Si el niño todavía no cumple 1 año, escriba 0.',
  },
  health: {
    text: `¿Alguna de estas cosas es cierta para usted? ${ANY_THAT_FIT}`,
    help: 'Un problema de salud puede ser una lesión o una enfermedad larga. Puede ser una condición de salud mental. Puede ser un problema con las drogas o el alcohol. Un grupo de apoyo por sí solo, como AA o NA, no es un programa de tratamiento.',
    options: {
      ssi_ssdi: 'Recibo SSI o SSDI (pagos por discapacidad del Seguro Social)',
      other_disability_pay:
        'Recibo otros pagos por discapacidad. Ejemplos: del VA, de compensación para trabajadores (workers\u2019 comp) o de un seguro privado.',
      health_condition:
        'Tengo un problema de salud, del cuerpo o de la mente, que me hace difícil trabajar o hacer las tareas diarias',
      in_treatment: 'Voy a un programa de tratamiento por consumo de drogas o alcohol',
      cares_for_disabled: 'Cuido a una persona que tiene una discapacidad o está muy enferma',
    },
  },
  situations: {
    text: `¿Alguna de estas cosas es cierta para usted? ${ANY_THAT_FIT}`,
    help: '¿Solicitó beneficios de desempleo y todavía está esperando? ¿El VA le paga a la tasa del 100%? Si es así, avise a ODHS. Eso también podría contar. En Oregon, los niños en cuidado de crianza (foster care) reciben OHP. OHP es Medicaid.',
    options: {
      veteran_total: 'Soy veterano. El VA califica mi discapacidad como total (100%)',
      veteran_partial: 'Soy veterano. El VA califica mi discapacidad en menos del 100%',
      foster_care_at_18:
        'Estaba en cuidado de crianza (foster care) cuando cumplí 18 años. Tenía OHP o Medicaid mientras estaba en cuidado de crianza',
      tanf_jobs: 'Recibo ayuda en efectivo de TANF y estoy cumpliendo con sus reglas de trabajo (mi plan de JOBS)',
      unemployment_benefits: 'Recibo beneficios de desempleo ahora',
      recent_release: 'Salí de la cárcel o de la prisión en los últimos 9 meses',
    },
  },
  school: {
    text: '¿Está en la preparatoria (high school), en un programa de GED, en la universidad o colegio (college), o en una escuela técnica o de oficios?',
    help: '¿No sabe? Pregunte en su escuela si usted cuenta como estudiante de al menos medio tiempo. Más adelante hay una pregunta sobre los programas de capacitación para el trabajo.',
    options: {
      half_time_or_more: 'Sí, medio tiempo o más',
      less_than_half_time: 'Sí, menos de medio tiempo',
      none: 'No',
    },
  },
  workHours: {
    text: 'En un mes normal, ¿cuántas horas trabaja por paga?',
    help: 'Cuente todos sus empleos, los trabajos por encargo o por aplicación, y el trabajo por cuenta propia. Cuente también el trabajo que hace a cambio de vivienda u otras necesidades. Si sabe cuántas horas trabaja en una semana, multiplíquelas por 4. Escriba 0 si no trabaja ahora.',
  },
  monthlyEarnings: {
    text: 'En un mes normal, ¿cuánto gana por su trabajo antes de impuestos?',
    help: `Sume la paga de todos sus empleos. Use la cantidad antes de que le quiten los impuestos. ${SELF_EMPLOYED_COSTS} ${CLOSE_GUESS}`,
  },
  householdMonthlyIncome: {
    text: 'En un mes normal, ¿cuánto dinero recibe su hogar en total, antes de impuestos?',
    help: `Para OHP, los ingresos de su hogar pueden cumplir con la regla. Cuente su paga y la paga de su esposo o esposa, si vive con usted. ${SELF_EMPLOYED_COSTS} ODHS decide quién más cuenta. Cuente también los pagos de desempleo y del Seguro Social. No cuente SSI, SNAP, manutención de hijos, reembolsos de impuestos ni la mayoría de los beneficios del VA. ${CLOSE_GUESS}`,
  },
  otherActivities: {
    text: `¿Hace alguna de estas cosas? ${ANY_THAT_FIT}`,
    options: {
      work_program:
        'Un programa de trabajo o de capacitación para el trabajo, como STEP o un programa de WorkSource en Oregon',
      volunteer: 'Trabajo voluntario o servicio comunitario para un grupo que puede confirmar mis horas',
    },
  },
  workProgramHours: {
    text: 'En un mes normal, ¿cuántas horas pasa en el programa de trabajo o de capacitación? No cuente el tiempo que pasa solo buscando empleo.',
    help: 'El tiempo que pasa solo buscando empleo podría no contar. En la mayoría de los programas, tiene que ser menos de la mitad de sus horas. Si en su caso es así, pida a ODHS que también lo cuente.',
  },
  volunteerHours: {
    text: 'En un mes normal, ¿cuántas horas hace de trabajo voluntario?',
    help: 'Para OHP, cuente solo las horas con una agencia pública o una organización sin fines de lucro que lleve un registro de ellas, y no cuente el trabajo político. Para SNAP, necesita una carta firmada que muestre sus horas.',
  },
  otherFacts: {
    text: `Ya casi terminamos. ¿Alguna de estas cosas es cierta para usted? ${ANY_THAT_FIT}`,
    options: {
      seasonal:
        'Mi trabajo es de temporada. Trabajo solo una parte del año, por ejemplo en el campo, en la pesca o en la temporada de fiestas',
      hospital_stay:
        'Pasé al menos una noche en un hospital, un centro de enfermería (nursing home) o un hospital de salud mental en los últimos 6 meses',
      medical_travel:
        'Tuve que viajar lejos de casa por mucho tiempo para recibir atención por una enfermedad grave. La atención era para mí o para alguien que depende de mí',
      disaster: 'El Presidente declaró un desastre o una emergencia en mi condado',
    },
  },
  earningsLast6Months: {
    text: '¿Cuánto ganó por su trabajo en los últimos 6 meses, en total, antes de impuestos?',
    help: `Sume los 6 meses. ${SELF_EMPLOYED_COSTS} ${CLOSE_GUESS}`,
  },
};

const ruleLabels: CoverageStrings['ruleLabels'] = {
  'ohp.covered.adult_group':
    'A quién se aplica la regla de trabajo de OHP: adultos de 19 a 64 años en el grupo de adultos de OHP',
  'ohp.auto.under_19': 'Menor de 19 años: la regla se da por cumplida',
  'ohp.auto.medicare': 'Con Medicare: la regla se da por cumplida',
  'ohp.auto.other_group': 'En otro grupo de OHP: la regla se da por cumplida',
  'ohp.auto.recent_release': 'En la cárcel o prisión en los 3 meses antes de un mes: ese mes se da por cumplido',
  'ohp.exempt.former_foster_youth': 'Jóvenes menores de 26 años que estuvieron en cuidado de crianza (foster care)',
  'ohp.exempt.former_foster_youth_group':
    'Quién cuenta como joven que estuvo en cuidado de crianza: menor de 26 años, en cuidado de crianza a los 18 y con Medicaid en ese momento',
  'ohp.exempt.tribal': 'Personas indígenas estadounidenses y nativas de Alaska',
  'ohp.exempt.caregiver_child': 'Padre, madre o persona que cuida a un niño de 13 años o menos',
  'ohp.exempt.caregiver_disabled':
    'Padre, madre o persona que cuida a alguien con una discapacidad: quién cuenta como cuidador',
  'ohp.exempt.veteran_total': 'Veterano con calificación de discapacidad total (100 por ciento), sea permanente o no',
  'ohp.exempt.medically_frail':
    'Médicamente frágil o con necesidades médicas especiales: una condición de salud que hace difícil cumplir con la regla',
  'ohp.exempt.tanf': 'Cumplir con las reglas de trabajo de TANF',
  'ohp.exempt.snap_work_rule': 'En un hogar que recibe SNAP y sin exención de las reglas de trabajo de SNAP',
  'ohp.exempt.snap_work_rule_reading':
    'Cómo lee la agencia federal el motivo de SNAP: la regla de SNAP tiene que aplicarse a usted, y el estado no revisa si usted la cumple',
  'ohp.exempt.treatment': 'En un programa de tratamiento por consumo de drogas o alcohol',
  'ohp.exempt.pregnant': 'Embarazada, o con cobertura después de un embarazo',
  'ohp.exempt.postpartum':
    'Cobertura por 12 meses después de un embarazo, para una persona que tuvo Medicaid mientras estaba embarazada',
  'ohp.activity.work': 'Trabajar al menos 80 horas al mes',
  'ohp.activity.community_service': 'Servicio comunitario por al menos 80 horas al mes: qué cuenta',
  'ohp.activity.work_program': 'Un programa de trabajo por al menos 80 horas al mes',
  'ohp.activity.school': 'Estudiar al menos medio tiempo: qué escuelas cuentan',
  'ohp.activity.combination':
    'Una combinación de horas de trabajo, servicio, programa de trabajo y escuela que sume 80',
  'ohp.activity.income': 'Ingresos mensuales del hogar de al menos 80 horas al salario mínimo federal',
  'ohp.activity.seasonal': 'Trabajadores de temporada: ingreso promedio de los últimos 6 meses',
  'ohp.hardship.optional': 'Meses difíciles que un estado puede decidir perdonar. Oregon sí lo hace',
  'ohp.timing.lookback': 'Qué meses se revisan',
  'ohp.timing.six_month_renewal':
    'Renovación de OHP cada 6 meses para el grupo de adultos, excepto los miembros indígenas estadounidenses y nativos de Alaska',
  'ohp.reporting.data_first': 'El estado debe revisar primero los registros que ya tiene',
  'ohp.reporting.notice_30_days':
    'Aviso y 30 días para responder, contados desde el día en que usted lo recibe, antes de que OHP pueda terminar',
  'ohp.timing.federal_start': 'Cuándo deben empezar los estados a aplicar la regla',
  'ohp.timing.oregon_start':
    'Cuándo empieza Oregon a aplicar la regla, y por cuánto tiempo se le puede dar más plazo a un estado',
  'ohp.consequence.marketplace':
    'Ayuda para pagar las primas del Mercado de Seguros Médicos (Marketplace) después de perder OHP por esta regla',
  'snap.covered.age': 'A quién se aplica, por edad, el límite de tiempo de SNAP. Oregon lo aplica de los 18 a los 64 años',
  'snap.limit.three_in_36': 'El límite de tiempo de SNAP: 3 meses en 36 sin cumplir con la regla de trabajo',
  'snap.exempt.unfit': 'No puede trabajar por una razón de salud física o mental',
  'snap.exempt.unfit_proof': 'Cómo mostrar que usted no puede trabajar',
  'snap.exempt.child_under_14': 'Tener a su cargo a un niño menor de 14 años',
  'snap.exempt.general_work_rules': 'Con exención según las reglas generales de trabajo de SNAP',
  'snap.exempt.pregnant': 'Embarazada',
  'snap.exempt.tribal': 'Personas indígenas estadounidenses y nativas de Alaska',
  'snap.exempt.removed_2023':
    'La ley de 2025 reemplazó la lista de exenciones. Las personas sin hogar, los veteranos y los jóvenes que estuvieron en cuidado de crianza ya no están en ella',
  'snap.exempt.unemployment_benefits':
    'Recibir beneficios de desempleo, o haberlos solicitado y seguir sus reglas de trabajo',
  'snap.exempt.tanf_work_rules': 'Cumplir con las reglas de trabajo de TANF',
  'snap.exempt.child_under_6': 'Cuidar a un niño menor de 6 años',
  'snap.exempt.care_incapacitated': 'Cuidar a una persona que no puede cuidarse a sí misma',
  'snap.exempt.student': 'Estudiante inscrito al menos medio tiempo',
  'snap.exempt.treatment': 'En un programa de tratamiento por consumo de drogas o alcohol',
  'snap.exempt.thirty_hours_or_wages':
    'Trabajar 30 horas a la semana, o ganar lo mismo que 30 horas al salario mínimo',
  'snap.exempt.discretionary': 'Exenciones adicionales que el estado puede repartir',
  'snap.activity.work': 'Trabajar 20 horas a la semana, en promedio durante el mes',
  'snap.activity.work_types': 'Qué cuenta como trabajo',
  'snap.activity.unpaid_work': 'Trabajo sin paga y trabajo voluntario',
  'snap.activity.work_program': 'Un programa de trabajo por 20 horas a la semana',
  'snap.activity.workfare': 'Trabajo a cambio de beneficios (workfare)',
  'snap.activity.combination': 'Sumar las horas de trabajo y las horas de un programa de trabajo',
  'snap.activity.oregon_earnings': 'Oregon: ganar al menos $580 al mes',
  'snap.reporting.good_cause': 'Horas que faltaron por una buena razón',
  'snap.reporting.hours_drop': 'Avisar a la agencia cuando sus horas bajan de 20 a la semana',
  'snap.timing.regain': 'Cómo recuperar SNAP después del límite de tiempo',
  'snap.timing.area_waiver': 'Áreas donde el límite de tiempo está en pausa',
};

const ruleNotes: CoverageStrings['ruleNotes'] = {
  'ohp.timing.six_month_renewal':
    'La ley federal fija renovaciones cada seis meses a partir de enero de 2027. Oregon dice que empiezan a finales de 2027 y no ha dado una fecha.',
  'snap.activity.oregon_earnings':
    'Esta regla sobre la paga está en el sitio web de ODHS, no en la regla federal. Dos páginas de ODHS la explican con palabras distintas. Pregunte a ODHS antes de confiar en ella.',
  'snap.timing.area_waiver':
    'ODHS dice que siete condados y algunas tierras tribales están exentos hasta el fin de 2026. No ha publicado la lista para 2027. Consulte con ODHS.',
};

const headlines: CoverageStrings['headlines'] = {
  ohp: {
    not_applicable: 'Parece que la regla de trabajo de OHP no se aplica a usted.',
    exempt: 'Parece que usted tiene una exención de la regla de trabajo de OHP.',
    meeting: 'Parece que usted cumple con la regla de trabajo de OHP.',
    short: 'Parece que la regla de trabajo de OHP se aplica a usted, y parece que le falta para cumplirla.',
    cannot_tell: 'Aún no podemos saber si usted cumple con la regla de trabajo de OHP.',
  },
  snap: {
    not_applicable: 'Parece que la regla de trabajo de SNAP no se aplica a usted.',
    exempt: 'Parece que usted tiene una exención de la regla de trabajo de SNAP.',
    meeting: 'Parece que usted cumple con la regla de trabajo de SNAP.',
    short: 'Parece que la regla de trabajo de SNAP se aplica a usted, y parece que le falta para cumplirla.',
    cannot_tell: 'Aún no podemos saber si usted cumple con la regla de trabajo de SNAP.',
  },
};

const headlineVariants: CoverageStrings['headlineVariants'] = {
  ohp_through_snap:
    'Parece que, por ahora, usted tiene una exención de la regla de trabajo de OHP. Esto dura solo mientras usted reciba SNAP y la regla de trabajo de SNAP se aplique a usted.',
  ohp_short_may_be_exempt:
    'Parece que la regla de trabajo de OHP se aplica a usted, y parece que le falta para cumplirla. Un motivo que usted dio podría darle una exención. Pregunte a {agency}.',
  snap_short_may_be_exempt:
    'Parece que la regla de trabajo de SNAP se aplica a usted, y parece que le falta para cumplirla. Un motivo que usted dio podría darle una exención. Pregunte a {agency}.',
  snap_county_through:
    'Parece que la regla de trabajo de SNAP no se aplica en el condado de {county} hasta el {date}. Aún no podemos saber cómo será en {nextYear}.',
};

const reasons: CoverageStrings['reasons'] = {
  ohp_under_19: 'Usted tiene menos de {minAge} años. La regla de trabajo de OHP empieza a los {minAge} años.',
  ohp_65_or_older:
    'Usted tiene más de {maxAge} años. La regla de trabajo de OHP se aplica a adultos de {minAge} a {maxAge} años.',
  ohp_medicare: 'Usted tiene Medicare. La regla de trabajo de OHP no se aplica a las personas con Medicare.',
  ohp_pregnant: 'Usted está embarazada. La regla de trabajo de OHP no se aplica a las personas embarazadas.',
  ohp_group_unknown:
    'La regla se aplica a los adultos que reciben OHP por medio del grupo de adultos. {agency} sabe en qué grupo está usted. Si recibe OHP de otra manera, puede que la regla no se aplique a usted.',
  ohp_medicare_unknown: 'Usted no sabe con seguridad si tiene Medicare. Si lo tiene, parece que la regla no se aplica a usted.',
  ohp_hours_met:
    'Horas al mes que usted informó, de trabajo, trabajo voluntario y programas de trabajo: {hours}. La regla pide {required}.',
  ohp_hours_short:
    'Horas al mes que usted informó, de trabajo, trabajo voluntario y programas de trabajo: {hours}. La regla pide {required}. Horas que parece que le faltan: {short}.',
  ohp_income_met:
    'Usted informó que gana {earnings} al mes por su trabajo. Eso es al menos {threshold}, así que parece que su paga cumple con la regla. {agency} decide qué cuenta como ingreso.',
  ohp_household_income_met:
    'Usted informó {income} al mes de ingresos del hogar. Eso es al menos {threshold}, así que parece que cumple con la regla. {agency} decide de quién son los ingresos que cuentan.',
  ohp_income_short:
    'Usted informó {earnings} al mes de ingresos. Para cumplir por ingresos, su hogar necesita al menos {threshold} al mes.',
  ohp_school_met: 'Usted estudia al menos medio tiempo. Parece que eso cumple con la regla.',
  ohp_school_part_time:
    'Usted estudia menos de medio tiempo. El tiempo de clase puede contar para las horas: unas {hours} horas al mes por cada hora de crédito. Pida a {agency} que lo cuente.',
  ohp_seasonal_maybe:
    'Su trabajo es de temporada. Su paga de los últimos {months} meses da un promedio de {average} al mes. La regla pide {threshold}. {agency} decide si su trabajo cuenta como trabajo de temporada.',
  ohp_seasonal_short:
    'Su paga de los últimos {months} meses da un promedio de {average} al mes. Para cumplir por trabajo de temporada se necesitan {threshold}.',
  ohp_unemployment_not_listed: 'Recibir beneficios de desempleo no está en la lista de exenciones de OHP.',
  ohp_if_snap_stops:
    'Si su SNAP se detiene, la regla de trabajo de OHP se aplica a usted por sí sola. Lo mismo pasa si {agency} le da una exención de la regla de trabajo de SNAP. Así es como quedaría usted en ese caso.',
  ohp_snap_not_counted:
    'Usted recibe SNAP, pero parece que la regla de trabajo de SNAP no se aplica a usted. Por eso SNAP no le da una exención de la regla de trabajo de OHP. Oregon dice que entonces usted necesita cumplir con la regla de OHP o tener una exención de OHP.',
  snap_under_18: 'Usted tiene menos de {minAge} años. La regla de trabajo de SNAP empieza a los {minAge} años.',
  snap_65_or_older:
    'Usted tiene más de {maxAge} años. La regla de trabajo de SNAP se aplica a adultos de {minAge} a {maxAge} años.',
  snap_pregnant: 'Usted está embarazada. La regla de trabajo de SNAP no se aplica durante el embarazo.',
  snap_county_waived: 'El límite de tiempo de SNAP está en pausa en el condado de {county} en este momento.',
  snap_county_unknown:
    'Puede que el límite de tiempo de SNAP se aplique donde usted vive. No pudimos confirmarlo para su condado. Consulte con {agency}.',
  snap_county_exempt_list:
    '{agency} puso al condado de {county} en la lista de exentos de la regla de trabajo de SNAP hasta el {date}. No ha publicado una lista para {nextYear}. Pregunte a {agency} si la regla se aplica a usted ahora.',
  snap_county_exempt_through:
    '{agency} dice que el condado de {county} es un lugar donde las personas no tienen que cumplir con la regla de trabajo de SNAP hasta el {date}.',
  snap_county_next_list:
    '{agency} no ha publicado la lista de condados exentos para {nextYear}. La lista puede cambiar cada enero. Revise otra vez en enero. O pregunte a {agency} ahora.',
  snap_if_rule_returns:
    'Si la regla de trabajo de SNAP se aplica en el condado de {county} en {nextYear}, así es como quedaría usted.',
  snap_oregon_pay_maybe:
    'Usted informó que gana {earnings} al mes por su trabajo. El sitio web de {agency} dice que una paga de al menos {threshold} al mes podría cumplir con la regla. Pida a {agency} que cuente su paga.',
  snap_hours_met:
    'Horas al mes que usted informó: {hours}. La regla pide {required} horas al mes. Eso es {weekly} horas a la semana.',
  snap_hours_short:
    'Horas al mes que usted informó y que cuentan con seguridad: {hours}. La regla pide {required}. Horas que parece que le faltan: {short}.',
  snap_hours_maybe:
    'Horas al mes que usted informó en total: {possible}. De esas, las que cuentan con seguridad son solo: {hours}. La regla pide {required}.',
  snap_thirty_hours_met:
    'Usted trabaja unas {weeklyHours} horas a la semana o más. Parece que eso, por sí solo, cumple con la regla.',
  snap_wages_met:
    'Usted informó que gana {earnings} al mes por su trabajo. Eso es más o menos {weekly} a la semana. Parece que una paga de {threshold} a la semana o más cumple con la regla.',
  snap_wages_met_monthly:
    'Usted informó que gana {earnings} al mes por su trabajo. {agency} dice que una paga de {oregon} al mes o más es suficiente. Parece que eso cumple con la regla.',
  snap_wages_short:
    'Usted informó que gana {earnings} al mes por su trabajo. Eso es más o menos {weekly} a la semana. Para cumplir por paga se necesitan {threshold} a la semana.',
  snap_veteran_not_exempt:
    'Ser veterano, por sí solo, no le da una exención de la regla de trabajo de SNAP. Esto cambió en 2025.',
  snap_foster_not_exempt:
    'Haber estado en cuidado de crianza (foster care) ya no le da una exención de la regla de trabajo de SNAP. Esto cambió en 2025.',
  child_age_unknown: 'Usted cuida a un niño. Necesitamos la edad del niño para saber si eso le da una exención.',
  hours_unknown: 'Aún no sabemos cuántas horas trabaja usted.',
};

const grounds: CoverageStrings['grounds'] = {
  ohp: {
    ohp_child: {
      text: 'Usted es el padre, la madre o la persona que cuida a un niño de {maxAge} años o menos. Parece que esto le da una exención.',
      claim: 'Asegúrese de que {agency} tenga a su niño anotado en su hogar, con la fecha de nacimiento correcta.',
      proof: CHILD_PROOF,
    },
    ohp_tribal: {
      text: 'Usted es indígena estadounidense o nativo de Alaska. Parece que esto le da una exención.',
      claim: 'Diga a {agency} que usted es indígena estadounidense o nativo de Alaska.',
      proof:
        'Su identificación tribal o su carta de inscripción en la tribu. Una carta de su clínica de salud para indígenas también sirve.',
    },
    ohp_veteran: {
      text: 'Usted es veterano, y el VA califica su discapacidad como total. Parece que esto le da una exención.',
      claim:
        'Diga a {agency} que usted es veterano. Diga que su calificación del VA es total (100%). Si la calificación no es permanente, es probable que tenga que confirmarla cada año.',
      proof: 'Su carta de beneficios del VA que muestre una calificación total (100%).',
    },
    ohp_treatment: {
      text: 'Usted está en un programa de tratamiento por consumo de drogas o alcohol. Parece que esto le da una exención.',
      claim:
        'Diga a {agency} que usted está en un programa de tratamiento. Pregunte si se pide un tiempo mínimo en el programa.',
      proof: TREATMENT_PROOF,
    },
    ohp_disability_benefits: {
      text: 'Usted recibe SSI o SSDI. En la lista de Oregon, recibir SSDI o SSI es una exención por salud. Además, parece que la regla de trabajo de OHP no se aplica a las personas que reciben SSI. Parece que esto le da una exención.',
      claim: `Diga a {agency} que usted recibe SSI o SSDI. Pida que anoten en su caso que usted tiene esta exención. ${NO_DOCTOR_NOTE_2027}`,
      proof: 'Su carta de concesión de beneficios del Seguro Social.',
    },
    ohp_tanf: {
      text: TANF_TEXT,
      claim:
        'No necesita enviar nada para esto. {agency} lo revisa en sus registros de TANF. Puede que una carta diga que la regla de trabajo de OHP se aplica a usted. Si es así, diga a {agency} que usted está cumpliendo con sus reglas de trabajo de TANF.',
      proof: TANF_PROOF,
    },
    ohp_postpartum: {
      text: 'Usted estuvo embarazada en los últimos 12 meses. Si tenía OHP mientras estaba embarazada, puede que la regla de trabajo de OHP no se aplique a usted por 12 meses después de que terminó el embarazo.',
      claim:
        'Diga a {agency} la fecha en que terminó su embarazo. Pida a {agency} que revise si usted tenía OHP en ese momento.',
      proof: 'Un registro del nacimiento, o de la fecha en que terminó el embarazo.',
    },
    ohp_foster: {
      text: 'Usted estaba en cuidado de crianza (foster care) cuando cumplió 18 años, tenía OHP o Medicaid en ese momento, y tiene menos de {underAge} años. Parece que esto le da una exención.',
      claim:
        'No necesita enviar nada para esto. {agency} lo revisa en sus registros. Puede que una carta diga que la regla de trabajo de OHP se aplica a usted. Si es así, diga a {agency} que usted estaba en cuidado de crianza a los 18 años.',
      proof: FOSTER_PROOF,
    },
    ohp_snap_work_rule: {
      text: 'Usted recibe SNAP, y parece que la regla de trabajo de SNAP se aplica a usted. Parece que las personas de ese grupo están exentas de la regla de trabajo de OHP. Esto dura solo mientras usted reciba SNAP y su regla de trabajo se aplique a usted.',
      claim:
        'No necesita enviar nada para esto. {agency} lo revisa en sus registros de SNAP. Avise a {agency} de inmediato si su SNAP se detiene.',
      proof: SNAP_HOURS_PROOF,
    },
    ohp_health_condition: {
      text: 'Usted tiene un problema de salud que le hace difícil trabajar o hacer las tareas diarias. Puede que cuente como \u201cmédicamente frágil\u201d, que es una exención. Esto puede incluir un problema con las drogas o el alcohol en los últimos 5 años. {agency} decide esto.',
      claim: `Pregunte a {agency} cómo hacer para que anoten en su caso que usted es médicamente frágil. ${NO_DOCTOR_NOTE_2027}`,
      proof:
        'Una nota de su médico, enfermero o consejero que diga cuál es su problema de salud y cómo le limita.',
    },
    ohp_care_disabled: {
      text: 'Usted cuida a una persona con una discapacidad. Esto podría darle una exención si usted da ese cuidado de manera regular. Si la persona no es de su familia y no vive con usted, la regla pide 80 horas de cuidado al mes. {agency} decide esto.',
      claim:
        'Diga a {agency} que usted cuida a una persona con una discapacidad, cada cuánto la cuida, y si viven juntos. Pregunte si eso le da una exención.',
      proof: CARE_PROOF,
    },
    ohp_recent_release: {
      text: 'Usted salió de la cárcel o de la prisión hace poco. Los meses que siguen a la salida se dan por cumplidos. La ley federal cubre {months} meses. Oregon mira {applying} meses hacia atrás cuando usted solicita y {renewing} meses cuando renueva. Esto es solo por un tiempo.',
      claim: 'Diga a {agency} la fecha en que salió.',
      proof: 'Sus papeles de salida de la cárcel o prisión.',
    },
    ohp_hospital_stay: {
      text: 'Usted pasó un tiempo en un hospital o en un centro de cuidados en los últimos 6 meses. Un estado puede dar por cumplido el mes de su estadía si usted lo pide.',
      claim: 'Diga a {agency} las fechas de su estadía. Pregunte si pueden perdonarle ese mes.',
      proof: 'Sus papeles de alta o una factura que muestre las fechas.',
    },
    ohp_medical_travel: {
      text: 'Usted tuvo que viajar lejos de casa por mucho tiempo para recibir atención por una enfermedad grave. Un estado puede dar por cumplido ese mes si usted lo pide.',
      claim:
        'Diga a {agency} las fechas en que estuvo fuera para recibir atención. Pregunte si pueden perdonarle ese mes.',
      proof: 'Una carta de la clínica o del hospital que muestre las fechas de la atención.',
    },
    ohp_disaster: {
      text: 'Su condado tiene un desastre o una emergencia federal declarados. Un estado puede dar por cumplidos esos meses.',
      claim: 'Pregunte a {agency} si pueden perdonarle los meses del desastre.',
      proof: 'Una noticia o un aviso que nombre a su condado y las fechas.',
    },
  },
  snap: {
    snap_child: {
      text: 'Usted tiene a su cargo a un niño menor de {underAge} años que vive con usted. Parece que esto le da una exención.',
      claim: 'Asegúrese de que {agency} tenga a su niño en su caso de SNAP, con la fecha de nacimiento correcta.',
      proof: CHILD_PROOF,
    },
    snap_unemployment: {
      text: 'Usted recibe beneficios de desempleo. Parece que esto le da una exención.',
      claim: 'Diga a {agency} que usted recibe beneficios de desempleo.',
      proof: 'Su carta de concesión de beneficios de desempleo o su registro de pagos.',
    },
    snap_tribal: {
      text: 'Usted es miembro inscrito de una tribu, o es nativo de Alaska. Parece que esto le da una exención.',
      claim: 'Diga a {agency} que usted es miembro de una tribu o nativo de Alaska.',
      proof:
        'Su identificación tribal o su carta de inscripción en la tribu, o un registro que muestre que usted es nativo de Alaska.',
    },
    snap_disability_benefits: {
      text: 'Usted recibe pagos por discapacidad. Parece que eso muestra que usted tiene una exención por razones de salud.',
      claim: 'Diga a {agency} que usted recibe pagos por discapacidad.',
      proof: 'Su carta de concesión de beneficios del Seguro Social, del VA o de su compañía de seguros.',
    },
    snap_student: {
      text: 'Usted estudia al menos medio tiempo. Parece que esto le da una exención del límite de tiempo.',
      claim:
        'Diga a {agency} que usted es estudiante de al menos medio tiempo. Si está en la universidad o colegio (college), pregunte por las otras reglas de SNAP para estudiantes.',
      proof: SCHOOL_LETTER,
    },
    snap_treatment: {
      text: 'Usted va a un programa de tratamiento por consumo de drogas o alcohol. Parece que esto le da una exención.',
      claim: 'Diga a {agency} que usted está en un programa de tratamiento.',
      proof: TREATMENT_PROOF,
    },
    snap_tanf: {
      text: TANF_TEXT,
      claim:
        'Diga a {agency} que usted está cumpliendo con sus reglas de trabajo de TANF. Pida que su caso de SNAP lo muestre.',
      proof: TANF_PROOF,
    },
    snap_tribal_ihs: {
      text: 'Usted puede recibir atención de los servicios de salud para indígenas. Puede que tenga una exención. Oregon tiene esto en su lista de exenciones. {agency} decide esto.',
      claim:
        'Diga a {agency} que usted puede recibir atención de los servicios de salud para indígenas. Pregunte si eso le da una exención.',
      proof: 'Una carta de su clínica de salud para indígenas.',
    },
    snap_health_condition: {
      text: 'Usted tiene un problema de salud que le hace difícil trabajar. Puede que tenga una exención si un proveedor médico dice que usted no puede trabajar.',
      claim:
        'Pida a su médico, enfermero o consejero una nota corta que diga que usted no puede trabajar. Désela a {agency}.',
      proof: 'Una copia de esa nota.',
    },
    snap_care_disabled: {
      text: 'Usted cuida a una persona que tiene una discapacidad o está muy enferma. Esto podría darle una exención si esa persona no puede cuidarse a sí misma. La persona no tiene que vivir con usted. {agency} decide esto.',
      claim: 'Diga a {agency} que usted cuida a esta persona. Pregunte si eso le da una exención.',
      proof: CARE_PROOF,
    },
  },
};

export const COVERAGE_STRINGS_ES: CoverageStrings = {
  /** Oregon's Spanish pages write money and dates this way: $1,160 and "1 de enero de 2027". */
  locale: 'es-US',
  disclaimer:
    'Esto es un cálculo aproximado, no es asesoría legal. Solo ODHS u OHA pueden decidir su caso. Confirme con ellos antes de actuar.',
  agency: { ohp: 'ODHS', snap: 'ODHS' },
  agencyHelp:
    'ODHS significa Departamento de Servicios Humanos de Oregon. OHA significa Autoridad de Salud de Oregon. OHA administra OHP.',
  programs: { ohp: 'Plan de Salud de Oregon (OHP)', snap: 'Beneficios de alimentos de SNAP' },
  noneOfThese: 'Ninguna de estas',
  questions,
  ruleLabels,
  ruleNotes,
  headlines,
  headlineVariants,
  reasons,
  grounds,
  groundVariants: {
    snap_veteran_rating: {
      text: 'Usted es veterano con una calificación de discapacidad del VA. Si recibe pagos por discapacidad del VA, eso podría darle una exención por razones de salud. Oregon tiene en su lista de exentos a los veteranos con una calificación de cualquier porcentaje. {agency} decide esto.',
      claim: 'Diga a {agency} que usted es veterano con una calificación del VA. Diga si recibe pagos del VA.',
      proof: 'Su carta de beneficios del VA que muestre su calificación y sus pagos.',
    },
    ohp_other_disability_pay: {
      text: 'Usted recibe pagos por discapacidad. Puede que cuente como \u201cmédicamente frágil\u201d, que es una exención. {agency} decide esto según su salud, no solo por los pagos.',
      claim: `Diga a {agency} que usted recibe pagos por discapacidad, y por qué. Pida que anoten en su caso que usted es médicamente frágil. ${NO_DOCTOR_NOTE_2027}`,
      proof: 'Su carta de concesión de beneficios del VA o de su compañía de seguros.',
    },
    ohp_foster_at_page_age: {
      text: 'Usted estaba en cuidado de crianza (foster care) cuando cumplió 18 años. La ley federal incluye a los jóvenes menores de {underAge} años que estuvieron en cuidado de crianza. La página de OHP de Oregon dice de 19 a {pageAge} años. Por eso, esto todavía podría darle una exención a los {pageAge} años.',
      claim:
        'Pregunte a {agency} si la exención para jóvenes que estuvieron en cuidado de crianza todavía se aplica a usted a los {pageAge} años.',
      proof: FOSTER_PROOF,
    },
    ohp_snap_work_rule_open: {
      text: 'Usted recibe SNAP. Si la regla de trabajo de SNAP se aplica a usted, puede que tenga una exención de la regla de trabajo de OHP. Eso dura solo mientras usted reciba SNAP. Si tiene una exención de la regla de SNAP, la regla de OHP se aplica por sí sola.',
      claim:
        'Pregunte a {agency} si la regla de trabajo de SNAP se aplica a usted, y si eso cubre también la regla de trabajo de OHP.',
      proof: SNAP_HOURS_PROOF,
    },
  },
  hardship: {
    pending: 'Oregon todavía no ha dicho si va a permitir esto.',
    adopted: 'Oregon permite esto.',
  },
  tell: {
    nothing_to_send: 'No necesita enviar nada en este momento.',
    answer_any_notice:
      'Si de todos modos recibe una carta sobre la regla de trabajo, no la ignore. Contéstela y diga por qué la regla no se aplica a usted.',
    tell_pregnant: 'Diga a {agency} que usted está embarazada, si todavía no lo ha hecho.',
    tell_medicare: 'Asegúrese de que {agency} sepa que usted tiene Medicare.',
    report_hours: 'Reporte sus horas o su paga cuando {agency} se lo pida, y en cada renovación.',
    report_drop: 'Avise a {agency} si sus horas o su paga bajan.',
    ohp_tell_2027:
      'Oregon dice que en 2027 usted puede decirle a {agency} que una exención le corresponde sin enviar comprobantes. Si un aviso pide comprobantes, envíelos. En 2028 se van a necesitar comprobantes para más exenciones.',
    report_both:
      'Reporte las dos cosas: sus horas y el motivo por el que podría tener una exención. Si no le aceptan una, la otra todavía puede protegerle.',
    backup_hours: 'Parece que sus horas o su paga también cumplen con la regla. Repórtelas también, como respaldo.',
    claim_and_work:
      'Pida la exención ahora. También trate de llegar a las horas, por si no le aprueban la exención.',
    talk_soon:
      'Llame o visite a {agency} pronto. Pregunte qué cuenta en su caso, y qué hacer si no puede llegar a las horas.',
    report_rise: 'Avise a {agency} en cuanto sus horas o su paga suban.',
    snap_ground_plan:
      'No cuente solo con SNAP para conservar OHP. Si su SNAP se detiene, la regla de trabajo de OHP se aplica a usted por sí sola. Trate de llegar también a las horas de OHP, si puede.',
    check_county_list:
      'Pregunte a {agency} en enero si su condado sigue en la lista de exentos. Luego haga esta revisión otra vez.',
    missing_answer: 'Conteste la pregunta que falta para tener un resultado más claro.',
    ask_agency:
      'Pregunte a {agency} sobre la pregunta que queda abierta. Hasta que lo sepa, haga sus planes como si la regla se aplicara a usted.',
    confirm: 'Confirme este resultado con {agency}. Solo ellos pueden decidir su caso.',
  },
  keep: {
    notices: 'Todas las cartas que {agency} le envíe.',
    copies: 'Una copia de todo lo que usted envíe, con la fecha en que lo envió.',
    pay_stubs: 'Talones de pago, o una carta de su jefe que muestre sus horas y su paga.',
    household_income:
      'Comprobantes de los ingresos de su hogar, como talones de pago, cartas de beneficios, estados de cuenta del banco o formularios de impuestos.',
    hours_log: 'Un registro sencillo de sus horas de cada mes.',
    volunteer_note: 'Una nota firmada del lugar donde hace trabajo voluntario, con sus fechas y horas.',
    program_record: 'Una carta o un registro de asistencia de su programa de trabajo.',
    school_letter: SCHOOL_LETTER,
    medicare_card: 'Una copia de su tarjeta de Medicare.',
    pregnancy_note:
      'Una nota de su médico o clínica que muestre que usted está embarazada y la fecha probable de parto.',
  },
  timing: {
    ohp_notice_window:
      'Si {agency} no puede confirmar que usted cumple con la regla, tiene que enviarle un aviso. Desde el día en que lo reciba, usted tiene {days} días para mostrar que cumple con la regla, o que la regla no se aplica a usted. El aviso se cuenta como recibido {receipt} días después de la fecha impresa en él. Su OHP sigue activo durante esos {days} días.',
    ohp_data_first:
      '{agency} debe revisar primero los registros que ya tiene, como los datos de paga. Puede que usted no necesite enviar nada.',
    ohp_lookback_unknown:
      'La regla se revisa cuando usted solicita y antes de cada renovación. Oregon no ha dicho cuántos meses va a revisar.',
    ohp_lookback_known:
      'La regla se revisa cuando usted solicita y en cada renovación. Cuando usted solicita, Oregon revisa el mes anterior. En una renovación, usted necesita cumplir con la regla en al menos {months} de los {window} meses anteriores a su fecha de renovación.',
    ohp_renewal:
      'La ley federal pasa a los adultos de este grupo de OHP a una renovación cada {months} meses. Oregon dice que esto empieza a finales de 2027. No se aplica a los miembros indígenas estadounidenses y nativos de Alaska.',
    ohp_start_unknown:
      'La ley federal dice que los estados deben empezar a aplicar esta regla a más tardar el {federalDate}, a menos que reciban más tiempo. Lo más tarde que un estado puede esperar es el {latestDate}. La fecha de inicio para Oregon no está confirmada.',
    ohp_start_known: 'Oregon empieza a aplicar esta regla el {date}.',
    ohp_no_closure:
      'Oregon dice que, hasta el {date}, usted no perderá OHP ni se lo negarán por no cumplir con esta regla. Oregon no ha dicho qué pasa después de esa fecha. Siga reportando, y lea todas las cartas.',
    ohp_no_closure_ended:
      'Oregon dijo que usted no perdería OHP ni se lo negarían por no cumplir con esta regla, pero solo hasta el {date}. Esa fecha ya pasó. Pregunte a {agency} qué pasa ahora. Siga reportando, y lea todas las cartas.',
    ohp_marketplace:
      'Si OHP termina por esta regla, puede que usted no reciba ayuda para pagar un plan de salud del Mercado de Seguros Médicos (Marketplace). Puede volver a solicitar OHP en cualquier momento.',
    snap_three_months:
      'Si usted no cumple con la regla y no tiene una exención, puede recibir SNAP solo por {limitMonths} meses en un período de {windowMonths} meses. En Oregon, el período actual va del {periodStart} al {periodEnd}.',
    snap_regain:
      'Si SNAP se detiene, usted puede recuperarlo. Trabaje, haga trabajo voluntario o participe en un programa de trabajo por {hours} horas en {days} días seguidos. Luego avise a {agency}. También puede recuperarlo si llega a tener una exención.',
    snap_good_cause:
      'Si por poco tiempo le faltaron horas por una razón que usted no podía controlar, avise a {agency}. Estar enfermo, una emergencia familiar o no tener transporte son ejemplos. Puede que aún cuente como que cumple con la regla.',
    snap_report_by:
      'Si en un mes sus horas bajan de {required}, avise a {agency} a más tardar el día {day} del mes siguiente.',
    snap_county_applies: 'El límite de tiempo de SNAP está en vigor en el condado de {county}.',
    ohp_snap_ground_ends:
      'Si usted no cumple con la regla de trabajo de SNAP, SNAP puede detenerse después de {limitMonths} meses. Entonces también se termina este motivo de exención de la regla de trabajo de OHP.',
  },
  options: {
    ohp_more_hours:
      'Aumente sus horas al mes. Horas que le faltan: {short}. Puede combinar horas de trabajo, de trabajo voluntario y de programas de trabajo para llegar a {required}.',
    ohp_income_route:
      'O tenga ingresos del hogar de al menos {threshold} al mes antes de impuestos. Entonces las horas no importan. La paga de su esposo o esposa y los pagos de desempleo pueden contar.',
    ohp_school_route:
      'O inscríbase al menos medio tiempo en la preparatoria (high school), en un programa de GED, en la universidad o colegio (college), o en una escuela técnica o de oficios.',
    ohp_seasonal_route:
      'Si su trabajo es de temporada, puede que en su lugar cuente su paga promedio de los últimos {months} meses.',
    ohp_hardship_route:
      'Un estado puede perdonar meses difíciles, como una estadía en el hospital o un desastre. Oregon no ha dicho si lo hará.',
    ohp_hardship_adopted:
      'Oregon perdona algunos meses difíciles. Una noche en un hospital, un viaje largo para recibir atención médica o un desastre en su condado son ejemplos. Pregunte a {agency}.',
    ohp_ask_exemption:
      'Si su salud o el cuidado de su familia le hacen difícil trabajar, pregunte a {agency} si tiene una exención. Cuidar a un niño de {maxAge} años o menos que no vive con usted también podría contar.',
    snap_more_hours:
      'Trabaje más horas al mes para llegar a {required}. Horas que le faltan: {short}. Llegar a {required} horas al mes es trabajar {weekly} horas a la semana.',
    snap_mix_route:
      'Puede combinar horas de trabajo con paga, de trabajo voluntario y de programas de trabajo para llegar a {required}.',
    snap_program_route:
      'O entre a un programa de trabajo, como STEP o un programa de WorkSource en Oregon, por {required} horas al mes. Puede que solo buscar empleo no cuente.',
    snap_workfare_route:
      'Pregunte a {agency} sobre el trabajo a cambio de beneficios (workfare). En ese programa usted trabaja para un grupo público o sin fines de lucro para conservar su SNAP.',
    snap_income_route:
      'O gane al menos {threshold} a la semana por su trabajo antes de impuestos. Eso es más o menos {monthly} al mes.',
    snap_income_route_oregon:
      'O gane al menos {threshold} a la semana por su trabajo antes de impuestos. Eso es más o menos {monthly} al mes. {agency} dice que {oregon} al mes es suficiente.',
    snap_work_types:
      'El trabajo que usted hace a cambio de cosas como la renta o la comida puede contar. El trabajo voluntario también cuenta, con una carta firmada que muestre sus horas.',
    snap_oregon_pay_route:
      'El sitio web de {agency} dice que una paga de al menos {threshold} al mes también podría cumplir con la regla. Esto no está en la regla federal. Pregunte primero a {agency}.',
    snap_school_route:
      'Los estudiantes que están en la escuela o en capacitación al menos medio tiempo están exentos del límite de tiempo.',
    snap_discretionary:
      '{agency} tiene un número pequeño de exenciones adicionales que puede dar. Usted no puede obtener una por su cuenta, pero puede pedirla.',
    snap_ask_exemption:
      'Si su salud o el cuidado de su familia le hacen difícil trabajar, pregunte a {agency} si tiene una exención.',
  },
  deciders: {
    missing_answer: 'Necesitamos su respuesta a esta pregunta: {question}',
    ohp_medicare: 'Saber si usted tiene Medicare. Revise sus tarjetas de salud, o pregunte a {agency}.',
    ohp_seasonal:
      'Saber si {agency} cuenta su trabajo como trabajo de temporada. Si lo cuenta así, parece que su paga de los últimos {months} meses cumple con la regla.',
    snap_combination:
      'Saber si {agency} suma sus horas de trabajo y sus horas del programa de trabajo. Total de horas al mes, sumadas: {total}.',
    snap_volunteer:
      'Saber si {agency} cuenta como trabajo sus horas de trabajo voluntario. Horas de trabajo voluntario al mes: {hours}.',
    snap_county:
      'Saber en qué condado vive usted. {agency} dice que estos condados están exentos de la regla de trabajo de SNAP hasta el {date}: {counties}.',
    snap_county_list:
      'Saber si la regla de trabajo de SNAP se aplica ahora en el condado de {county}. {agency} lo puso en la lista de exentos hasta el {date}. No ha publicado una lista para {nextYear}. Pregunte a {agency}.',
    snap_ihs:
      'Saber si {agency} le da una exención porque usted puede recibir atención de los servicios de salud para indígenas. La página de SNAP de Oregon tiene esto en su lista de exenciones. La ley federal nombra a los miembros de tribus y no nombra esto. Pida a {agency} que lo marque en su caso.',
    snap_oregon_pay:
      'Saber si {agency} cuenta su paga de {earnings} al mes como que cumple con la regla. El sitio web de {agency} dice que una paga de al menos {threshold} al mes podría cumplirla. La regla federal cuenta horas. Pida a {agency} que cuente su paga.',
    ohp_postpartum:
      'Saber si usted tenía OHP mientras estaba embarazada. Si lo tenía, parece que por ahora la regla de trabajo de OHP no se aplica a usted. Eso dura hasta 12 meses después de que terminó el embarazo. Avise a {agency}.',
    ohp_snap_rule:
      'Saber si la regla de trabajo de SNAP se aplica a usted. Si se aplica, parece que usted tiene una exención de la regla de trabajo de OHP mientras reciba SNAP. Si {agency} le da una exención de la regla de SNAP, la regla de OHP se aplica por sí sola.',
    ohp_snap_county:
      'Saber si la regla de trabajo de SNAP se aplica en el condado de {county} en {nextYear}. {agency} no ha publicado esa lista. Si la regla de SNAP se aplica a usted, parece que usted tiene una exención de la regla de OHP mientras reciba SNAP.',
  },
};
