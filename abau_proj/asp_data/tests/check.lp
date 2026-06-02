
%%%%%%%%% Weights %%%%%%%%
% #show weight_not_in_subject/1.
% weight_not_in_subject(Subject) :- 
%     weight(_, Subject, _),
%     not subject(curso2, Subject).

% #show weight_not_in_degree/1.
% weight_not_in_degree(Degree) :- 
%     weight(Degree, _, _),
%     not degree(Degree).

%%%%%%%%% Dependencies %%%%%%%%
% #show first_course_dependency_not_in_subject/1.
% first_course_dependency_not_in_subject(Subject) :-
%     dependencia(_, Subject),
%     not subject(curso1, Subject).

% #show second_course_dependency_not_in_subject/1.
% second_course_dependency_not_in_subject(Subject) :-
%     dependencia(Subject, _),
%     not subject(curso2, Subject).

%%%%%%%% oblig %%%%%%%%

#show oblig_subject_not_in_subject/1.
oblig_subject_not_in_subject(Subject) :-
    oblig(_, _, Subject),
    not subject(_, Subject).

%%%%%%% opcion   %%%%%%%%

#show opcion_subject_not_in_subject/1.
opcion_subject_not_in_subject(Subject) :-
    opcion(_, _, Subject),
    not subject(_, Subject).


%%%%%%% optativa   %%%%%%%%
#show optativa_subject_not_in_subject/1.
optativa_subject_not_in_subject(Subject) :-
    optativa(_, Subject),
    not subject(_, Subject).





% #show comprobar_dependencia_2do_pesos/1.
% comprobar_dependencia_2do_pesos(Subject) :-
%     dependencia(Subject, _),
%     not weight(_, Subject, _).
