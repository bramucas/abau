%%%%%%% (2.A) ESPECIFICA MODALIDAD (OBLIGATORIAS) %%%%%%%
% card(C, M, T, Card) En el curso C de la modadlidad M, hay que escoger Card asignaturas del tipo T
% oblig(C, M, A)   La asignatura A, es de tipo obligatoria en el curso C de la modalidad M
% OJO: la cardinalidad de las obligatorias siempre es 1.
%       esto se puede aprovechar para mejorar los tiempos.

%%%% CIENCIAS %%%%
card(curso1, "Ciencias", oblig, 1).
oblig(curso1, "Ciencias", "Matemáticas I").

card(curso2, "Ciencias", oblig, 1).
oblig(curso2, "Ciencias", "Matemáticas II").
oblig(curso2, "Ciencias", "Matemáticas Aplicadas ás Ciencias Sociais II").

%%%%% ARTES PLASTICAS %%%%%

card(curso1, "Artes Plásticas", oblig, 1).
oblig(curso1, "Artes Plásticas", "Debuxo Artístico I").

card(curso2, "Artes Plásticas", oblig, 1).
oblig(curso2, "Artes Plásticas", "Debuxo Artístico II").

%%%% ARTES MUSICA %%%%%

card(curso1, "Artes Musicais", oblig, 1).
oblig(curso1, "Artes Musicais", "Análise Musical I").
oblig(curso1, "Artes Musicais", "Artes Escénicas I").

card(curso2, "Artes Musicais", oblig, 1).
oblig(curso2, "Artes Musicais", "Análise Musical II").
oblig(curso2, "Artes Musicais", "Artes Escénicas II").

%%%% HUMANIDADES %%%%%

card(curso1, "Humanidades", oblig, 1).
oblig(curso1, "Humanidades", "Latín I").
oblig(curso1, "Humanidades", "Matemáticas Aplicadas ás Ciencias Sociais I").

card(curso2, "Humanidades", oblig, 1).
oblig(curso2, "Humanidades", "Latín II").
oblig(curso2, "Humanidades", "Matemáticas Aplicadas ás Ciencias Sociais II").

%%%% GENERAL %%%%
card(curso1, "Xeral", oblig, 1).
oblig(curso1, "Xeral", "Matemáticas Xerais").

card(curso2, "Xeral", oblig, 1).
oblig(curso2, "Xeral", "Ciencias Xerais").