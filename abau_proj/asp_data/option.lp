%%%%%%% (2.B) ESPECIFICA MODALIDAD (DE OPCIÓN) %%%%%%%
% card(C, M, T, Card) En el curso C de la modadlidad M, hay que escoger Card asignaturas del tipo T
% opcion(C, M, A)   La asignatura A, es de tipo opción en el curso C de la modalidad M
card(curso1, "Ciencias", opcion, 2).
opcion(curso1, "Ciencias", "Física e Química").
opcion(curso1, "Ciencias", "Bioloxía, Xeoloxía e Ciencias Ambientais").
opcion(curso1, "Ciencias", "Debuxo Técnico I").
opcion(curso1, "Ciencias", "Tecnoloxía e Enxeñaría I").

card(curso2, "Ciencias", opcion, 2).
opcion(curso2, "Ciencias", "Física").
opcion(curso2, "Ciencias", "Química").
opcion(curso2, "Ciencias", "Bioloxía").
opcion(curso2, "Ciencias", "Xeoloxía e Ciencias Ambientais").
opcion(curso2, "Ciencias", "Debuxo Técnico II").
opcion(curso2, "Ciencias", "Tecnoloxía e Enxeñaría II").

%%%%%%% HUMANIDADES %%%%%%%%%%%%%%%

card(curso1, "Humanidades", opcion, 2).
opcion(curso1, "Humanidades", "Economía").
opcion(curso1, "Humanidades", "Grego I").
opcion(curso1, "Humanidades", "Historia Contemporánea").
opcion(curso1, "Humanidades", "Latín I").
opcion(curso1, "Humanidades", "Literatura Universal").
opcion(curso1, "Humanidades", "Matemáticas Aplicadas ás Ciencias Sociais I").

card(curso2, "Humanidades", opcion, 2).
opcion(curso2, "Humanidades", "Latín II").
opcion(curso2, "Humanidades", "Matemáticas Aplicadas ás Ciencias Sociais II").
opcion(curso2, "Humanidades", "Grego II").
opcion(curso2, "Humanidades", "Empresa e Deseño de Modelos de Negocio").
opcion(curso2, "Humanidades", "Historia da Arte").
opcion(curso2, "Humanidades", "Xeografía").

%%%%%%%%%%% ARTES PLASTICAS %%%%%%%%%%%%%

card(curso1, "Artes Plásticas", opcion, 2).
opcion(curso1, "Artes Plásticas", "Cultura Audiovisual").
opcion(curso1, "Artes Plásticas", "Debuxo Técnico Aplicado ás Artes Plásticas e ao Deseño I").
opcion(curso1, "Artes Plásticas", "Proxectos Artísticos").
opcion(curso1, "Artes Plásticas", "Volume").

card(curso2, "Artes Plásticas", opcion, 2).
opcion(curso2, "Artes Plásticas", "Debuxo Técnico Aplicado ás Artes Plásticas e ao Deseño II").
opcion(curso2, "Artes Plásticas", "Deseño").
opcion(curso2, "Artes Plásticas", "Fundamentos Artísticos").
opcion(curso2, "Artes Plásticas", "Técnicas de Expresión Gráfico-Plástica").

%%%%%%%%%%% ARTES MUSICA %%%%%%%%%%%%%

card(curso1, "Artes Musicais", opcion, 2).
opcion(curso1, "Artes Musicais", "Análise Musical I").
opcion(curso1, "Artes Musicais", "Artes Escénicas I").
opcion(curso1, "Artes Musicais", "Coro e Técnica Vocal I").
opcion(curso1, "Artes Musicais", "Cultura Audiovisual").
opcion(curso1, "Artes Musicais", "Linguaxe Musical").

card(curso2, "Artes Musicais", opcion, 2).
opcion(curso2, "Artes Musicais", "Análise Musical II").
opcion(curso2, "Artes Musicais", "Artes Escénicas II").
opcion(curso2, "Artes Musicais", "Coro e Técnica Vocal II").
opcion(curso2, "Artes Musicais", "Historia da Música e da Danza").
opcion(curso2, "Artes Musicais", "Literatura Dramática").

%%%%%%%%%%% GENERAL %%%%%%%%%%%%%

card(curso1, "Xeral", opcion, 2).
opcion(curso1, "Xeral", "Emprendemento").

card(curso2, "Xeral", opcion, 2).
opcion(curso2, "Xeral", "Movementos Culturais e Artísticos").

% Adicionalmente, cualquier asignatura de opción u obligatoria de cualquier modalidad puede ser opción en general.
opcion(Curso, "Xeral", Asignatura) :- opcion(Curso, _, Asignatura).
opcion(Curso, "Xeral", Asignatura) :- oblig(Curso, _, Asignatura).